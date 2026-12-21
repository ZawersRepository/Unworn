from fastapi import APIRouter, Depends, File, Response, UploadFile
from sqlalchemy.orm import Session

from app.db import get_db
from app.deps import current_user
from app.errors import AppError
from app.models.user import User
from app.routers.auth import clear_auth_cookies
from app.schemas.common import MessageResponse
from app.schemas.listing import WishlistItemOut
from app.schemas.me import (
    ChangePasswordRequest,
    MeResponse,
    PreferencesPatchRequest,
    ProfilePatchRequest,
    WantItemSchema,
    WantsPutRequest,
    WantsResponse,
)
from app.services import listing as listing_service
from app.services import profile as profile_service

router = APIRouter(prefix="/me", tags=["me"])

_ALLOWED_AVATAR_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
_MAX_AVATAR_BYTES = 5 * 1024 * 1024


@router.get("", response_model=MeResponse)
def get_me(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> MeResponse:
    return profile_service.get_me(db, user.id)


@router.patch("/profile", response_model=MeResponse)
def patch_profile(
    payload: ProfilePatchRequest,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> MeResponse:
    return profile_service.update_profile(db, user.id, payload)


@router.patch("/preferences", response_model=MeResponse)
def patch_preferences(
    payload: PreferencesPatchRequest,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> MeResponse:
    return profile_service.update_preferences(db, user.id, payload)


@router.post("/password", response_model=MessageResponse)
def post_password(
    payload: ChangePasswordRequest,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    profile_service.change_password(
        db,
        user.id,
        current_password=payload.current_password,
        new_password=payload.new_password,
    )
    return MessageResponse(message="Password updated.")


@router.get("/wants", response_model=WantsResponse)
def get_wants(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> WantsResponse:
    rows = profile_service.list_wants(db, user.id)
    return WantsResponse(
        items=[
            WantItemSchema(
                id=row.id,
                category=row.category,  # type: ignore[arg-type]
                size=row.size,
                condition=row.condition,  # type: ignore[arg-type]
            )
            for row in rows
        ]
    )


@router.put("/wants", response_model=WantsResponse)
def put_wants(
    payload: WantsPutRequest,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> WantsResponse:
    rows = profile_service.replace_wants(db, user.id, payload.items)
    return WantsResponse(
        items=[
            WantItemSchema(
                id=row.id,
                category=row.category,  # type: ignore[arg-type]
                size=row.size,
                condition=row.condition,  # type: ignore[arg-type]
            )
            for row in rows
        ]
    )


@router.post("/avatar", response_model=MeResponse)
async def upload_avatar(
    file: UploadFile = File(...),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> MeResponse:
    content_type = (file.content_type or "").lower()
    ext = _ALLOWED_AVATAR_TYPES.get(content_type)
    if ext is None:
        raise AppError(
            400,
            "INVALID_IMAGE_TYPE",
            "Only JPEG, PNG, and WebP images are allowed (max 5 MB).",
        )

    data = await file.read()
    if len(data) == 0:
        raise AppError(400, "EMPTY_IMAGE", "Uploaded image file is empty.")
    if len(data) > _MAX_AVATAR_BYTES:
        raise AppError(
            400,
            "IMAGE_TOO_LARGE",
            "Display picture must be 5 MB or smaller.",
        )

    return profile_service.set_avatar(db, user.id, data=data, ext=ext)


@router.delete("/avatar", response_model=MeResponse)
def delete_avatar(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> MeResponse:
    return profile_service.remove_avatar(db, user.id)


@router.get("/wishlist", response_model=list[WishlistItemOut])
def get_wishlist(
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> list[WishlistItemOut]:
    return listing_service.list_wishlist(db, user)


@router.delete("", response_model=MessageResponse)
def delete_me(
    response: Response,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> MessageResponse:
    profile_service.delete_account(db, user.id)
    clear_auth_cookies(response)
    return MessageResponse(message="Your account has been deleted.")
