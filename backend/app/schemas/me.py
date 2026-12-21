from datetime import datetime
from typing import Literal
import uuid

from pydantic import BaseModel, EmailStr, Field

CategoryType = Literal["tops", "bottoms", "outerwear", "dresses_traditional"]
ConditionType = Literal["new", "like_new", "good", "fair"]


class PreferencesSchema(BaseModel):
    categories: list[CategoryType] = Field(default_factory=list)
    sizes: list[str] = Field(default_factory=list)
    style_tags: list[str] = Field(default_factory=list)


class ProfileSchema(BaseModel):
    display_name: str
    avatar_path: str | None = None
    bio: str | None = None
    city: str | None = None
    preferences: PreferencesSchema


class WalletSummarySchema(BaseModel):
    available: int
    held: int
    locked: int


class MeResponse(BaseModel):
    id: uuid.UUID
    email: EmailStr
    email_verified: bool
    email_verified_at: datetime | None = None
    status: str
    role: str
    onboarding_done: bool
    profile: ProfileSchema
    wallet: WalletSummarySchema


class ProfilePatchRequest(BaseModel):
    display_name: str | None = Field(default=None, min_length=2, max_length=80)
    bio: str | None = Field(default=None, max_length=500)
    city: str | None = Field(default=None, max_length=120)
    avatar_path: str | None = Field(default=None, max_length=500)


class PreferencesPatchRequest(BaseModel):
    categories: list[CategoryType] = Field(default_factory=list)
    sizes: list[str] = Field(default_factory=list, max_length=20)
    style_tags: list[str] = Field(default_factory=list, max_length=20)
    city: str | None = Field(default=None, max_length=120)
    onboarding_done: bool | None = None


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class WantItemSchema(BaseModel):
    id: uuid.UUID | None = None
    category: CategoryType
    size: str = Field(min_length=1, max_length=32)
    condition: ConditionType | None = None


class WantsResponse(BaseModel):
    items: list[WantItemSchema]


class WantsPutRequest(BaseModel):
    items: list[WantItemSchema] = Field(default_factory=list, max_length=25)


class PublicProfileResponse(BaseModel):
    id: uuid.UUID
    display_name: str
    avatar_path: str | None = None
    bio: str | None = None
    city: str | None = None
    joined_at: datetime
    active_listings_count: int = 0
