import datetime as dt
import uuid

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base

LISTING_CATEGORIES = ("tops", "bottoms", "outerwear", "dresses")
LISTING_SIZES = (
    "XS",
    "S",
    "M",
    "L",
    "XL",
    "XXL",
    *(str(n) for n in range(28, 45)),
)
LISTING_CONDITIONS = ("New", "Like New", "Good", "Fair")
LISTING_STATUSES = ("draft", "active", "in_exchange", "exchanged", "removed")
PHOTO_ROLES = ("front", "back", "extra")


class Listing(Base):
    __tablename__ = "listings"

    seller_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(80), nullable=False)
    description: Mapped[str] = mapped_column(String(1000), default="", nullable=False)
    category: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    size: Mapped[str] = mapped_column(String(16), nullable=False, index=True)
    condition: Mapped[str] = mapped_column(String(16), nullable=False, index=True)
    colour: Mapped[str | None] = mapped_column(String(40), nullable=True)
    status: Mapped[str] = mapped_column(
        String(24), default="active", nullable=False, index=True
    )
    accepts_swaps: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    accepts_bids: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    starting_bid: Mapped[int | None] = mapped_column(Integer, nullable=True)
    genuine_confirmed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    approximate_area: Mapped[str | None] = mapped_column(String(120), nullable=True)
    published_at: Mapped[dt.datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True, index=True
    )

    seller: Mapped["User"] = relationship("User")  # type: ignore[name-defined]
    photos: Mapped[list["ListingPhoto"]] = relationship(
        back_populates="listing",
        cascade="all, delete-orphan",
        order_by="ListingPhoto.position.asc()",
    )


class ListingPhoto(Base):
    __tablename__ = "listing_photos"

    listing_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("listings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    url: Mapped[str] = mapped_column(String(500), nullable=False)
    role: Mapped[str] = mapped_column(String(16), default="extra", nullable=False)
    position: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    listing: Mapped["Listing"] = relationship(back_populates="photos")


class ListingLike(Base):
    __tablename__ = "listing_likes"
    __table_args__ = (
        UniqueConstraint("listing_id", "user_id", name="uq_listing_likes_listing_user"),
    )

    listing_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("listings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )


class WishlistItem(Base):
    __tablename__ = "wishlist_items"
    __table_args__ = (
        UniqueConstraint("listing_id", "user_id", name="uq_wishlist_items_listing_user"),
    )

    listing_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("listings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    listing: Mapped["Listing"] = relationship("Listing")


REPORT_REASONS = ("counterfeit", "misleading_condition", "inappropriate", "spam", "other")


class ListingReport(Base):
    __tablename__ = "listing_reports"

    listing_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("listings.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    reporter_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    reason: Mapped[str] = mapped_column(String(40), nullable=False)
    details: Mapped[str | None] = mapped_column(String(500), nullable=True)
    status: Mapped[str] = mapped_column(String(24), default="open", nullable=False)
