from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


ListingCategory = Literal["tops", "bottoms", "outerwear", "dresses"]
ListingCondition = Literal["New", "Like New", "Good", "Fair"]
ListingStatus = Literal["draft", "active", "in_exchange", "exchanged", "removed"]
PhotoRole = Literal["front", "back", "extra"]


class ListingPhotoIn(BaseModel):
    url: str = Field(min_length=1, max_length=500)
    role: PhotoRole = "extra"


class ListingPhotoOut(BaseModel):
    id: str
    url: str
    role: str
    position: int


class ListingCreate(BaseModel):
    title: str = Field(min_length=1, max_length=80)
    description: str = Field(default="", max_length=1000)
    category: ListingCategory
    size: str = Field(min_length=1, max_length=16)
    condition: ListingCondition
    colour: str | None = Field(default=None, max_length=40)
    accepts_swaps: bool = True
    accepts_bids: bool = False
    starting_bid: int | None = Field(default=None, ge=1)
    genuine_confirmed: bool = False
    approximate_area: str | None = Field(default=None, max_length=120)
    status: Literal["draft", "active"] = "active"
    photos: list[ListingPhotoIn] = Field(default_factory=list, max_length=6)


class ListingUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=80)
    description: str | None = Field(default=None, max_length=1000)
    category: ListingCategory | None = None
    size: str | None = Field(default=None, min_length=1, max_length=16)
    condition: ListingCondition | None = None
    colour: str | None = Field(default=None, max_length=40)
    accepts_swaps: bool | None = None
    accepts_bids: bool | None = None
    starting_bid: int | None = Field(default=None, ge=1)
    genuine_confirmed: bool | None = None
    approximate_area: str | None = Field(default=None, max_length=120)
    status: Literal["draft", "active"] | None = None
    photos: list[ListingPhotoIn] | None = Field(default=None, max_length=6)


class ListingSummaryOut(BaseModel):
    id: str
    title: str
    category: str
    size: str
    condition: str
    status: str
    accepts_swaps: bool
    accepts_bids: bool
    starting_bid: int | None
    approximate_area: str | None
    main_photo_url: str | None
    photos: list[ListingPhotoOut] = Field(default_factory=list)
    seller_id: str
    seller_display_name: str
    likes_count: int = 0
    is_liked: bool = False
    is_saved: bool = False
    published_at: datetime | None
    created_at: datetime


class ListingDetailOut(ListingSummaryOut):
    description: str
    colour: str | None
    genuine_confirmed: bool
    photos: list[ListingPhotoOut]
    condition_disclaimer: str


class ListingListOut(BaseModel):
    items: list[ListingSummaryOut]
    total: int
    page: int
    page_size: int


class LikeToggleOut(BaseModel):
    listing_id: str
    likes_count: int
    is_liked: bool


class WishlistToggleOut(BaseModel):
    listing_id: str
    is_saved: bool


class WishlistItemOut(BaseModel):
    listing_id: str
    saved_at: datetime
    is_available: bool
    listing: ListingSummaryOut


ReportReason = Literal["counterfeit", "misleading_condition", "inappropriate", "spam", "other"]


class ListingReportCreate(BaseModel):
    reason: ReportReason
    details: str | None = Field(default=None, max_length=500)


class ListingReportOut(BaseModel):
    id: str
    listing_id: str
    reason: str
    status: str
    created_at: datetime
