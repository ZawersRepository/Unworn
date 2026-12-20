import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import current_user, require_verified
from app.models.user import User
from app.schemas.listing import (
    ListingCreate,
    ListingDetailOut,
    ListingListOut,
    ListingSummaryOut,
    ListingUpdate,
)
from app.services import listing as listing_service

router = APIRouter(prefix="/listings", tags=["listings"])


@router.get("", response_model=ListingListOut)
def browse_listings(
    q: str | None = Query(default=None),
    category: str | None = Query(default=None),
    size: str | None = Query(default=None),
    condition: str | None = Query(default=None),
    offer_type: str | None = Query(default=None, pattern="^(swap|bid)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    _: User = Depends(current_user),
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
    user: User = Depends(require_verified),
    db: Session = Depends(get_db),
) -> ListingDetailOut:
    return listing_service.create_listing(db, user, payload)


@router.get("/{listing_id}", response_model=ListingDetailOut)
def get_listing(
    listing_id: uuid.UUID,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> ListingDetailOut:
    return listing_service.get_listing_detail(db, listing_id, user)


@router.patch("/{listing_id}", response_model=ListingDetailOut)
def update_listing(
    listing_id: uuid.UUID,
    payload: ListingUpdate,
    user: User = Depends(require_verified),
    db: Session = Depends(get_db),
) -> ListingDetailOut:
    return listing_service.update_listing(db, user, listing_id, payload)


@router.delete("/{listing_id}", status_code=204)
def delete_listing(
    listing_id: uuid.UUID,
    user: User = Depends(require_verified),
    db: Session = Depends(get_db),
) -> None:
    listing_service.delete_listing(db, user, listing_id)
