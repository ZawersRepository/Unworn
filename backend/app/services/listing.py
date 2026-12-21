import uuid

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.db import utcnow
from app.errors import AppError
from app.models.listing import (
    LISTING_CATEGORIES,
    LISTING_CONDITIONS,
    LISTING_SIZES,
    Listing,
    ListingLike,
    ListingPhoto,
    ListingReport,
    WishlistItem,
)
from app.models.settings import Setting
from app.models.user import User
from app.schemas.listing import (
    LikeToggleOut,
    ListingCreate,
    ListingDetailOut,
    ListingListOut,
    ListingPhotoIn,
    ListingPhotoOut,
    ListingReportCreate,
    ListingReportOut,
    ListingSummaryOut,
    ListingUpdate,
    WishlistItemOut,
    WishlistToggleOut,
)

DEFAULT_MAX_STARTING_BID = 500
CONDITION_DISCLAIMER = (
    "Declared condition was entered by the Seller and has not been checked by Unworn."
)


def _get_max_starting_bid(db: Session) -> int:
    row = db.scalar(select(Setting).where(Setting.key == "max_starting_bid"))
    if row is None:
        return DEFAULT_MAX_STARTING_BID
    try:
        return int(row.value)
    except ValueError:
        return DEFAULT_MAX_STARTING_BID


def _validate_listing_fields(
    db: Session,
    *,
    category: str,
    size: str,
    condition: str,
    accepts_swaps: bool,
    accepts_bids: bool,
    starting_bid: int | None,
    genuine_confirmed: bool,
    status: str,
    photos: list[ListingPhotoIn] | list[ListingPhoto],
) -> None:
    if category not in LISTING_CATEGORIES:
        raise AppError(422, "INVALID_CATEGORY", "Unsupported garment category.", fields={"category": "Invalid category."})
    if size not in LISTING_SIZES:
        raise AppError(422, "INVALID_SIZE", "Unsupported garment size.", fields={"size": "Invalid size."})
    if condition not in LISTING_CONDITIONS:
        raise AppError(422, "INVALID_CONDITION", "Unsupported condition.", fields={"condition": "Invalid condition."})
    if not accepts_swaps and not accepts_bids:
        raise AppError(
            422,
            "OFFER_TYPE_REQUIRED",
            "Select swap offers, token bids, or both.",
            fields={"accepts_swaps": "Choose at least one offer type."},
        )
    if accepts_bids:
        if starting_bid is None or starting_bid < 1:
            raise AppError(
                422,
                "INVALID_STARTING_BID",
                "Starting bid must be at least 1 token.",
                fields={"starting_bid": "Starting bid must be at least 1 token."},
            )
        max_cap = _get_max_starting_bid(db)
        if starting_bid > max_cap:
            raise AppError(
                422,
                "STARTING_BID_EXCEEDS_CAP",
                f"Starting bid cannot exceed {max_cap} tokens.",
                fields={"starting_bid": f"Cannot exceed {max_cap} tokens."},
            )

    if status == "active":
        if not genuine_confirmed:
            raise AppError(
                422,
                "GENUINE_CONFIRMATION_REQUIRED",
                "Confirm the item is genuine before publishing.",
                fields={"genuine_confirmed": "Required before publishing."},
            )
        if len(photos) < 2 or len(photos) > 6:
            raise AppError(
                422,
                "INVALID_PHOTO_COUNT",
                "Publishing requires between 2 and 6 photos.",
                fields={"photos": "Provide 2 to 6 photos."},
            )
        roles = {p.role for p in photos}
        if "front" not in roles or "back" not in roles:
            raise AppError(
                422,
                "MISSING_PHOTO_ROLES",
                "Mark one photo as front and one as back.",
                fields={"photos": "Front and back photos are required."},
            )


def _fetch_engagement_maps(
    db: Session,
    listing_ids: list[uuid.UUID],
    viewer: User | None,
) -> tuple[dict[uuid.UUID, int], set[uuid.UUID], set[uuid.UUID]]:
    if not listing_ids:
        return {}, set(), set()

    counts_rows = db.execute(
        select(ListingLike.listing_id, func.count(ListingLike.id))
        .where(ListingLike.listing_id.in_(listing_ids))
        .group_by(ListingLike.listing_id)
    ).all()
    likes_counts = {row[0]: int(row[1]) for row in counts_rows}

    liked_ids: set[uuid.UUID] = set()
    saved_ids: set[uuid.UUID] = set()
    if viewer is not None:
        liked_ids = set(
            db.scalars(
                select(ListingLike.listing_id).where(
                    ListingLike.user_id == viewer.id,
                    ListingLike.listing_id.in_(listing_ids),
                )
            ).all()
        )
        saved_ids = set(
            db.scalars(
                select(WishlistItem.listing_id).where(
                    WishlistItem.user_id == viewer.id,
                    WishlistItem.listing_id.in_(listing_ids),
                )
            ).all()
        )

    return likes_counts, liked_ids, saved_ids


def _to_summary(
    listing: Listing,
    *,
    likes_count: int = 0,
    is_liked: bool = False,
    is_saved: bool = False,
) -> ListingSummaryOut:
    seller_name = (
        listing.seller.profile.display_name
        if listing.seller and listing.seller.profile
        else "Seller"
    )
    front_photo = next((p.url for p in listing.photos if p.role == "front"), None)
    main_photo = front_photo or (listing.photos[0].url if listing.photos else None)
    return ListingSummaryOut(
        id=str(listing.id),
        title=listing.title,
        category=listing.category,
        size=listing.size,
        condition=listing.condition,
        status=listing.status,
        accepts_swaps=listing.accepts_swaps,
        accepts_bids=listing.accepts_bids,
        starting_bid=listing.starting_bid,
        approximate_area=listing.approximate_area,
        main_photo_url=main_photo,
        photos=[
            ListingPhotoOut(
                id=str(p.id),
                url=p.url,
                role=p.role,
                position=p.position,
            )
            for p in listing.photos
        ],
        seller_id=str(listing.seller_id),
        seller_display_name=seller_name,
        likes_count=likes_count,
        is_liked=is_liked,
        is_saved=is_saved,
        published_at=listing.published_at,
        created_at=listing.created_at,
    )


def _to_detail(
    listing: Listing,
    *,
    likes_count: int = 0,
    is_liked: bool = False,
    is_saved: bool = False,
) -> ListingDetailOut:
    summary = _to_summary(
        listing,
        likes_count=likes_count,
        is_liked=is_liked,
        is_saved=is_saved,
    )
    return ListingDetailOut(
        **summary.model_dump(),
        description=listing.description,
        colour=listing.colour,
        genuine_confirmed=listing.genuine_confirmed,
        condition_disclaimer=CONDITION_DISCLAIMER,
    )


def create_listing(db: Session, seller: User, payload: ListingCreate) -> ListingDetailOut:
    _validate_listing_fields(
        db,
        category=payload.category,
        size=payload.size,
        condition=payload.condition,
        accepts_swaps=payload.accepts_swaps,
        accepts_bids=payload.accepts_bids,
        starting_bid=payload.starting_bid,
        genuine_confirmed=payload.genuine_confirmed,
        status=payload.status,
        photos=payload.photos,
    )

    now = utcnow()
    listing = Listing(
        seller_id=seller.id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        category=payload.category,
        size=payload.size,
        condition=payload.condition,
        colour=payload.colour.strip() if payload.colour else None,
        status=payload.status,
        accepts_swaps=payload.accepts_swaps,
        accepts_bids=payload.accepts_bids,
        starting_bid=payload.starting_bid if payload.accepts_bids else None,
        genuine_confirmed=payload.genuine_confirmed,
        approximate_area=payload.approximate_area.strip() if payload.approximate_area else None,
        published_at=now if payload.status == "active" else None,
    )
    db.add(listing)
    db.flush()

    for idx, photo in enumerate(payload.photos):
        db.add(
            ListingPhoto(
                listing_id=listing.id,
                url=photo.url.strip(),
                role=photo.role,
                position=idx,
            )
        )

    db.commit()
    loaded = db.scalar(
        select(Listing)
        .options(joinedload(Listing.photos), joinedload(Listing.seller).joinedload(User.profile))
        .where(Listing.id == listing.id)
    )
    assert loaded is not None
    return _to_detail(loaded)


def list_listings(
    db: Session,
    *,
    q: str | None = None,
    category: str | None = None,
    size: str | None = None,
    condition: str | None = None,
    offer_type: str | None = None,
    page: int = 1,
    page_size: int = 20,
    viewer: User | None = None,
) -> ListingListOut:
    stmt = (
        select(Listing)
        .options(joinedload(Listing.photos), joinedload(Listing.seller).joinedload(User.profile))
        .where(Listing.status == "active")
    )
    count_stmt = select(func.count(Listing.id)).where(Listing.status == "active")

    if q and q.strip():
        pattern = f"%{q.strip()}%"
        cond = or_(Listing.title.ilike(pattern), Listing.description.ilike(pattern))
        stmt = stmt.where(cond)
        count_stmt = count_stmt.where(cond)
    if category:
        stmt = stmt.where(Listing.category == category)
        count_stmt = count_stmt.where(Listing.category == category)
    if size:
        stmt = stmt.where(Listing.size == size)
        count_stmt = count_stmt.where(Listing.size == size)
    if condition:
        stmt = stmt.where(Listing.condition == condition)
        count_stmt = count_stmt.where(Listing.condition == condition)
    if offer_type == "swap":
        stmt = stmt.where(Listing.accepts_swaps.is_(True))
        count_stmt = count_stmt.where(Listing.accepts_swaps.is_(True))
    elif offer_type == "bid":
        stmt = stmt.where(Listing.accepts_bids.is_(True))
        count_stmt = count_stmt.where(Listing.accepts_bids.is_(True))

    total = int(db.scalar(count_stmt) or 0)
    offset = (page - 1) * page_size
    rows = db.scalars(
        stmt.order_by(Listing.published_at.desc().nullslast(), Listing.created_at.desc())
        .offset(offset)
        .limit(page_size)
    ).unique().all()

    listing_ids = [row.id for row in rows]
    likes_counts, liked_ids, saved_ids = _fetch_engagement_maps(db, listing_ids, viewer)

    return ListingListOut(
        items=[
            _to_summary(
                row,
                likes_count=likes_counts.get(row.id, 0),
                is_liked=row.id in liked_ids,
                is_saved=row.id in saved_ids,
            )
            for row in rows
        ],
        total=total,
        page=page,
        page_size=page_size,
    )


def list_my_listings(db: Session, seller: User) -> list[ListingSummaryOut]:
    rows = db.scalars(
        select(Listing)
        .options(joinedload(Listing.photos), joinedload(Listing.seller).joinedload(User.profile))
        .where(Listing.seller_id == seller.id, Listing.status != "removed")
        .order_by(Listing.created_at.desc())
    ).unique().all()
    likes_counts, _, _ = _fetch_engagement_maps(db, [row.id for row in rows], seller)
    return [
        _to_summary(row, likes_count=likes_counts.get(row.id, 0))
        for row in rows
    ]


def get_listing_detail(db: Session, listing_id: uuid.UUID, viewer: User | None) -> ListingDetailOut:
    listing = db.scalar(
        select(Listing)
        .options(joinedload(Listing.photos), joinedload(Listing.seller).joinedload(User.profile))
        .where(Listing.id == listing_id)
    )
    if listing is None or listing.status == "removed":
        raise AppError(404, "LISTING_NOT_FOUND", "Listing not found.")
    if listing.status == "draft" and (viewer is None or listing.seller_id != viewer.id):
        raise AppError(404, "LISTING_NOT_FOUND", "Listing not found.")
    likes_counts, liked_ids, saved_ids = _fetch_engagement_maps(db, [listing.id], viewer)
    return _to_detail(
        listing,
        likes_count=likes_counts.get(listing.id, 0),
        is_liked=listing.id in liked_ids,
        is_saved=listing.id in saved_ids,
    )


def update_listing(
    db: Session,
    seller: User,
    listing_id: uuid.UUID,
    payload: ListingUpdate,
) -> ListingDetailOut:
    listing = db.scalar(
        select(Listing)
        .options(joinedload(Listing.photos), joinedload(Listing.seller).joinedload(User.profile))
        .where(Listing.id == listing_id)
    )
    if listing is None or listing.status == "removed":
        raise AppError(404, "LISTING_NOT_FOUND", "Listing not found.")
    if listing.seller_id != seller.id:
        raise AppError(403, "FORBIDDEN", "You can only edit your own listings.")
    if listing.status in {"in_exchange", "exchanged"}:
        raise AppError(409, "LISTING_LOCKED", "Cannot edit a listing after an offer is accepted.")

    if payload.title is not None:
        listing.title = payload.title.strip()
    if payload.description is not None:
        listing.description = payload.description.strip()
    if payload.category is not None:
        listing.category = payload.category
    if payload.size is not None:
        listing.size = payload.size
    if payload.condition is not None:
        listing.condition = payload.condition
    if payload.colour is not None:
        listing.colour = payload.colour.strip() or None
    if payload.accepts_swaps is not None:
        listing.accepts_swaps = payload.accepts_swaps
    if payload.accepts_bids is not None:
        listing.accepts_bids = payload.accepts_bids
    if payload.starting_bid is not None:
        listing.starting_bid = payload.starting_bid
    if payload.genuine_confirmed is not None:
        listing.genuine_confirmed = payload.genuine_confirmed
    if payload.approximate_area is not None:
        listing.approximate_area = payload.approximate_area.strip() or None
    if payload.status is not None:
        if payload.status == "active" and listing.published_at is None:
            listing.published_at = utcnow()
        listing.status = payload.status

    if payload.photos is not None:
        listing.photos.clear()
        db.flush()
        for idx, photo in enumerate(payload.photos):
            listing.photos.append(
                ListingPhoto(
                    listing_id=listing.id,
                    url=photo.url.strip(),
                    role=photo.role,
                    position=idx,
                )
            )

    _validate_listing_fields(
        db,
        category=listing.category,
        size=listing.size,
        condition=listing.condition,
        accepts_swaps=listing.accepts_swaps,
        accepts_bids=listing.accepts_bids,
        starting_bid=listing.starting_bid if listing.accepts_bids else None,
        genuine_confirmed=listing.genuine_confirmed,
        status=listing.status,
        photos=listing.photos,
    )

    db.commit()
    db.refresh(listing)
    return _to_detail(listing)


def delete_listing(db: Session, seller: User, listing_id: uuid.UUID) -> None:
    listing = db.scalar(select(Listing).where(Listing.id == listing_id))
    if listing is None or listing.status == "removed":
        raise AppError(404, "LISTING_NOT_FOUND", "Listing not found.")
    if listing.seller_id != seller.id:
        raise AppError(403, "FORBIDDEN", "You can only delete your own listings.")
    if listing.status in {"in_exchange", "exchanged"}:
        raise AppError(409, "LISTING_LOCKED", "Cannot delete a listing after an offer is accepted.")

    listing.status = "removed"
    db.commit()


def _count_likes(db: Session, listing_id: uuid.UUID) -> int:
    return int(
        db.scalar(
            select(func.count(ListingLike.id)).where(ListingLike.listing_id == listing_id)
        )
        or 0
    )


def like_listing(db: Session, user: User, listing_id: uuid.UUID) -> LikeToggleOut:
    listing = db.scalar(select(Listing).where(Listing.id == listing_id))
    if listing is None or listing.status in {"removed", "draft"}:
        raise AppError(404, "LISTING_NOT_FOUND", "Listing not found.")
    if listing.seller_id == user.id:
        raise AppError(400, "CANNOT_LIKE_OWN_LISTING", "You cannot like your own listing.")

    existing = db.scalar(
        select(ListingLike).where(
            ListingLike.listing_id == listing_id,
            ListingLike.user_id == user.id,
        )
    )
    if existing is None:
        db.add(ListingLike(listing_id=listing_id, user_id=user.id))
        db.commit()

    return LikeToggleOut(
        listing_id=str(listing_id),
        likes_count=_count_likes(db, listing_id),
        is_liked=True,
    )


def unlike_listing(db: Session, user: User, listing_id: uuid.UUID) -> LikeToggleOut:
    listing = db.scalar(select(Listing).where(Listing.id == listing_id))
    if listing is None or listing.status in {"removed", "draft"}:
        raise AppError(404, "LISTING_NOT_FOUND", "Listing not found.")

    existing = db.scalar(
        select(ListingLike).where(
            ListingLike.listing_id == listing_id,
            ListingLike.user_id == user.id,
        )
    )
    if existing is not None:
        db.delete(existing)
        db.commit()

    return LikeToggleOut(
        listing_id=str(listing_id),
        likes_count=_count_likes(db, listing_id),
        is_liked=False,
    )


def save_to_wishlist(db: Session, user: User, listing_id: uuid.UUID) -> WishlistToggleOut:
    listing = db.scalar(select(Listing).where(Listing.id == listing_id))
    if listing is None or listing.status in {"removed", "draft"}:
        raise AppError(404, "LISTING_NOT_FOUND", "Listing not found.")
    if listing.seller_id == user.id:
        raise AppError(400, "CANNOT_SAVE_OWN_LISTING", "You cannot save your own listing to your wishlist.")

    existing = db.scalar(
        select(WishlistItem).where(
            WishlistItem.listing_id == listing_id,
            WishlistItem.user_id == user.id,
        )
    )
    if existing is None:
        db.add(WishlistItem(listing_id=listing_id, user_id=user.id))
        db.commit()

    return WishlistToggleOut(listing_id=str(listing_id), is_saved=True)


def remove_from_wishlist(db: Session, user: User, listing_id: uuid.UUID) -> WishlistToggleOut:
    existing = db.scalar(
        select(WishlistItem).where(
            WishlistItem.listing_id == listing_id,
            WishlistItem.user_id == user.id,
        )
    )
    if existing is not None:
        db.delete(existing)
        db.commit()

    return WishlistToggleOut(listing_id=str(listing_id), is_saved=False)


def list_wishlist(db: Session, user: User) -> list[WishlistItemOut]:
    rows = db.scalars(
        select(WishlistItem)
        .options(
            joinedload(WishlistItem.listing).joinedload(Listing.photos),
            joinedload(WishlistItem.listing).joinedload(Listing.seller).joinedload(User.profile),
        )
        .where(WishlistItem.user_id == user.id)
        .order_by(WishlistItem.created_at.desc())
    ).unique().all()

    listing_ids = [row.listing_id for row in rows if row.listing is not None]
    likes_counts, liked_ids, _ = _fetch_engagement_maps(db, listing_ids, user)

    return [
        WishlistItemOut(
            listing_id=str(row.listing_id),
            saved_at=row.created_at,
            is_available=row.listing.status == "active",
            listing=_to_summary(
                row.listing,
                likes_count=likes_counts.get(row.listing_id, 0),
                is_liked=row.listing_id in liked_ids,
                is_saved=True,
            ),
        )
        for row in rows
        if row.listing is not None
    ]


def report_listing(
    db: Session,
    user: User,
    listing_id: uuid.UUID,
    payload: ListingReportCreate,
) -> ListingReportOut:
    listing = db.scalar(select(Listing).where(Listing.id == listing_id))
    if listing is None or listing.status in {"removed", "draft"}:
        raise AppError(404, "LISTING_NOT_FOUND", "Listing not found.")
    if listing.seller_id == user.id:
        raise AppError(400, "CANNOT_REPORT_OWN_LISTING", "You cannot report your own listing.")

    report = ListingReport(
        listing_id=listing_id,
        reporter_id=user.id,
        reason=payload.reason,
        details=payload.details.strip() if payload.details else None,
        status="open",
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    return ListingReportOut(
        id=str(report.id),
        listing_id=str(report.listing_id),
        reason=report.reason,
        status=report.status,
        created_at=report.created_at,
    )
