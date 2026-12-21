from pathlib import Path
import uuid

from fastapi import APIRouter, Depends, File, Query, UploadFile
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db
from app.deps import current_user, optional_current_user
from app.errors import AppError
from app.models.user import User
from app.schemas.listing import (
    LikeToggleOut,
    ListingCreate,
    ListingDetailOut,
    ListingListOut,
    ListingReportCreate,
    ListingReportOut,
    ListingSummaryOut,
    ListingUpdate,
    WishlistToggleOut,
)
from app.services import listing as listing_service

router = APIRouter(prefix="/listings", tags=["listings"])

_ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
_MAX_IMAGE_BYTES = 5 * 1024 * 1024


@router.post("/upload-photo", status_code=201)
async def upload_listing_photo(
    file: UploadFile = File(...),
    _: User = Depends(current_user),
) -> dict[str, str]:
    content_type = (file.content_type or "").lower()
    ext = _ALLOWED_IMAGE_TYPES.get(content_type)
    if ext is None:
        raise AppError(
            400,
            "INVALID_IMAGE_TYPE",
            "Only JPEG, PNG, and WebP images are allowed.",
        )

    data = await file.read()
    if len(data) == 0:
        raise AppError(400, "EMPTY_IMAGE", "Uploaded image file is empty.")
    if len(data) > _MAX_IMAGE_BYTES:
        raise AppError(
            400,
            "IMAGE_TOO_LARGE",
            "Image must be 5 MB or smaller.",
        )

    settings = get_settings()
    listings_dir = Path(settings.media_dir) / "listings"
    listings_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    (listings_dir / filename).write_bytes(data)
    return {"url": f"/media/listings/{filename}"}


@router.get("", response_model=ListingListOut)
def browse_listings(
    q: str | None = Query(default=None),
    category: str | None = Query(default=None),
    size: str | None = Query(default=None),
    condition: str | None = Query(default=None),
    offer_type: str | None = Query(default=None, pattern="^(swap|bid)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    user: User | None = Depends(optional_current_user),
    db: Session = Depends(get_db),
) -> ListingListOut:
    return listing_service.list_listings(
        db,
        q=q,
        category=category,
        size=size,
        condition=condition,
        offer_type=offer_type,
        page=page,
        page_size=page_size,
        viewer=user,
    )


@router.get("/mine", response_model=list[ListingSummaryOut])
def my_listings(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> list[ListingSummaryOut]:
    return listing_service.list_my_listings(db, user)


@router.post("", response_model=ListingDetailOut, status_code=201)
def create_listing(
    payload: ListingCreate,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> ListingDetailOut:
    return listing_service.create_listing(db, user, payload)


@router.get("/{listing_id}", response_model=ListingDetailOut)
def get_listing(
    listing_id: uuid.UUID,
    user: User | None = Depends(optional_current_user),
    db: Session = Depends(get_db),
) -> ListingDetailOut:
    return listing_service.get_listing_detail(db, listing_id, user)


@router.patch("/{listing_id}", response_model=ListingDetailOut)
def update_listing(
    listing_id: uuid.UUID,
    payload: ListingUpdate,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> ListingDetailOut:
    return listing_service.update_listing(db, user, listing_id, payload)


@router.delete("/{listing_id}", status_code=204)
def delete_listing(
    listing_id: uuid.UUID,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> None:
    listing_service.delete_listing(db, user, listing_id)


@router.post("/{listing_id}/like", response_model=LikeToggleOut)
def like_listing(
    listing_id: uuid.UUID,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> LikeToggleOut:
    return listing_service.like_listing(db, user, listing_id)


@router.delete("/{listing_id}/like", response_model=LikeToggleOut)
def unlike_listing(
    listing_id: uuid.UUID,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> LikeToggleOut:
    return listing_service.unlike_listing(db, user, listing_id)


@router.post("/{listing_id}/wishlist", response_model=WishlistToggleOut)
def save_listing_to_wishlist(
    listing_id: uuid.UUID,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> WishlistToggleOut:
    return listing_service.save_to_wishlist(db, user, listing_id)


@router.delete("/{listing_id}/wishlist", response_model=WishlistToggleOut)
def remove_listing_from_wishlist(
    listing_id: uuid.UUID,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> WishlistToggleOut:
    return listing_service.remove_from_wishlist(db, user, listing_id)


@router.post("/{listing_id}/report", response_model=ListingReportOut, status_code=201)
def report_listing(
    listing_id: uuid.UUID,
    payload: ListingReportCreate,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> ListingReportOut:
    return listing_service.report_listing(db, user, listing_id, payload)
