from datetime import datetime
import uuid

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.db import get_db
from app.deps import optional_current_user
from app.errors import AppError
from app.models.listing import Listing
from app.models.user import User
from app.schemas.listing import ListingSummaryOut
from app.services import listing as listing_service

router = APIRouter(prefix="/users", tags=["users"])


class PublicProfileWithListingsOut(BaseModel):
    id: uuid.UUID
    display_name: str
    avatar_path: str | None = None
    bio: str | None = None
    city: str | None = None
    joined_at: datetime
    active_listings: list[ListingSummaryOut]


@router.get("/{user_id}", response_model=PublicProfileWithListingsOut)
def get_public_profile(
    user_id: uuid.UUID,
    viewer: User | None = Depends(optional_current_user),
    db: Session = Depends(get_db),
) -> PublicProfileWithListingsOut:
    user = db.scalar(
        select(User)
        .options(joinedload(User.profile))
        .where(User.id == user_id)
    )
    if user is None or user.status != "active":
        raise AppError(404, "USER_NOT_FOUND", "User not found.")

    active_rows = db.scalars(
        select(Listing)
        .options(
            joinedload(Listing.photos),
            joinedload(Listing.seller).joinedload(User.profile),
        )
        .where(Listing.seller_id == user.id, Listing.status == "active")
        .order_by(Listing.published_at.desc().nullslast(), Listing.created_at.desc())
    ).unique().all()

    listing_ids = [row.id for row in active_rows]
    likes_counts, liked_ids, saved_ids = listing_service._fetch_engagement_maps(
        db, listing_ids, viewer
    )

    profile = user.profile
    return PublicProfileWithListingsOut(
        id=user.id,
        display_name=profile.display_name if profile else "Unworn Member",
        avatar_path=profile.avatar_path if profile else None,
        bio=profile.bio if profile else None,
        city=profile.city if profile else None,
        joined_at=user.created_at,
        active_listings=[
            listing_service._to_summary(
                row,
                likes_count=likes_counts.get(row.id, 0),
                is_liked=row.id in liked_ids,
                is_saved=row.id in saved_ids,
            )
            for row in active_rows
        ],
    )
