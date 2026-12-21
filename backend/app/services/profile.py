from collections.abc import Callable
from pathlib import Path
import uuid

from sqlalchemy import delete, inspect, select, text, update
from sqlalchemy.orm import Session, joinedload

from app.config import get_settings

from app.db import utcnow
from app.errors import AppError
from app.models.user import Profile, RefreshToken, User, Want, default_preferences
from app.models.wallet import Wallet
from app.schemas.me import (
    MeResponse,
    PreferencesPatchRequest,
    PreferencesSchema,
    ProfilePatchRequest,
    ProfileSchema,
    WalletSummarySchema,
    WantItemSchema,
)
from app.services.security import hash_password, verify_password

# Registered obligation checkers allow Module 4 (bids/swaps/exchanges) or tests
# to block account deletion cleanly when open transactions exist.
ObligationChecker = Callable[[Session, uuid.UUID], str | None]
_obligation_checkers: list[ObligationChecker] = []


def register_obligation_checker(checker: ObligationChecker) -> None:
    if checker not in _obligation_checkers:
        _obligation_checkers.append(checker)


def clear_obligation_checkers() -> None:
    _obligation_checkers.clear()


def _check_database_open_obligations(db: Session, user_id: uuid.UUID) -> str | None:
    """
    Inspect Module 4 tables if present in the database (bids, swap_offers, exchanges)
    so DELETE /me protects active offers/exchanges without coupling Module 1 to Module 4 models.
    """
    bind = db.get_bind()
    inspector = inspect(bind)
    existing_tables = set(inspector.get_table_names())

    if "bids" in existing_tables:
        open_bid = db.execute(
            text(
                "SELECT 1 FROM bids WHERE bidder_id = :uid AND status = 'active' LIMIT 1"
            ),
            {"uid": str(user_id)},
        ).first()
        if open_bid is not None:
            return "You have an active bid. Withdraw it before deleting your account."

        if "listings" in existing_tables:
            incoming_bid = db.execute(
                text(
                    "SELECT 1 FROM bids b JOIN listings l ON b.listing_id = l.id "
                    "WHERE l.seller_id = :uid AND b.status = 'active' LIMIT 1"
                ),
                {"uid": str(user_id)},
            ).first()
            if incoming_bid is not None:
                return "One of your listings has an active bid. Resolve it before deleting your account."

    if "swap_offers" in existing_tables:
        open_swap = db.execute(
            text(
                "SELECT 1 FROM swap_offers WHERE offerer_id = :uid "
                "AND status IN ('requested', 'item_selected') LIMIT 1"
            ),
            {"uid": str(user_id)},
        ).first()
        if open_swap is not None:
            return "You have an open swap offer. Cancel it before deleting your account."

        if "listings" in existing_tables:
            incoming_swap = db.execute(
                text(
                    "SELECT 1 FROM swap_offers s JOIN listings l ON s.listing_id = l.id "
                    "WHERE l.seller_id = :uid AND s.status IN ('requested', 'item_selected') LIMIT 1"
                ),
                {"uid": str(user_id)},
            ).first()
            if incoming_swap is not None:
                return "One of your listings has an open swap offer. Resolve it before deleting your account."

    if "exchanges" in existing_tables:
        open_exchange = db.execute(
            text(
                "SELECT 1 FROM exchanges WHERE (seller_id = :uid OR buyer_id = :uid) "
                "AND status IN ('awaiting_handover', 'one_confirmed', 'return_requested', 'disputed') "
                "LIMIT 1"
            ),
            {"uid": str(user_id)},
        ).first()
        if open_exchange is not None:
            return "You have an active exchange in progress. Complete or resolve it before deleting your account."

    return None


def _load_full_user(db: Session, user_id: uuid.UUID) -> User:
    user = db.scalar(
        select(User)
        .options(joinedload(User.profile), joinedload(User.wallet))
        .where(User.id == user_id)
    )
    if user is None:
        raise AppError(404, "USER_NOT_FOUND", "User not found.")
    return user


def build_me_response(user: User) -> MeResponse:
    profile = user.profile
    wallet = user.wallet
    raw_prefs = (profile.preferences if profile and profile.preferences else default_preferences())
    prefs = PreferencesSchema(
        categories=raw_prefs.get("categories", []),
        sizes=raw_prefs.get("sizes", []),
        style_tags=raw_prefs.get("style_tags", []),
    )
    return MeResponse(
        id=user.id,
        email=user.email,
        email_verified=user.email_verified_at is not None,
        email_verified_at=user.email_verified_at,
        status=user.status,
        role=user.role,
        onboarding_done=user.onboarding_done,
        profile=ProfileSchema(
            display_name=profile.display_name if profile else user.email,
            avatar_path=profile.avatar_path if profile else None,
            bio=profile.bio if profile else None,
            city=profile.city if profile else None,
            preferences=prefs,
        ),
        wallet=WalletSummarySchema(
            available=wallet.available if wallet else 0,
            held=wallet.held if wallet else 0,
            locked=wallet.locked if wallet else 0,
        ),
    )


def get_me(db: Session, user_id: uuid.UUID) -> MeResponse:
    user = _load_full_user(db, user_id)
    return build_me_response(user)


def update_profile(
    db: Session,
    user_id: uuid.UUID,
    payload: ProfilePatchRequest,
) -> MeResponse:
    user = _load_full_user(db, user_id)
    if user.profile is None:
        user.profile = Profile(
            user_id=user.id,
            display_name=user.email,
            preferences=default_preferences(),
        )
        db.add(user.profile)

    fields_set = payload.model_fields_set
    if "display_name" in fields_set and payload.display_name is not None:
        user.profile.display_name = payload.display_name.strip()
    if "bio" in fields_set:
        user.profile.bio = payload.bio.strip() if payload.bio else None
    if "city" in fields_set:
        user.profile.city = payload.city.strip() if payload.city else None
    if "avatar_path" in fields_set:
        user.profile.avatar_path = payload.avatar_path

    db.commit()
    return build_me_response(_load_full_user(db, user_id))


def update_preferences(
    db: Session,
    user_id: uuid.UUID,
    payload: PreferencesPatchRequest,
) -> MeResponse:
    user = _load_full_user(db, user_id)
    if user.profile is None:
        user.profile = Profile(
            user_id=user.id,
            display_name=user.email,
            preferences=default_preferences(),
        )
        db.add(user.profile)

    user.profile.preferences = {
        "categories": list(dict.fromkeys(payload.categories)),
        "sizes": [s.strip() for s in dict.fromkeys(payload.sizes) if s.strip()],
        "style_tags": [t.strip() for t in dict.fromkeys(payload.style_tags) if t.strip()],
    }
    if "city" in payload.model_fields_set:
        user.profile.city = payload.city.strip() if payload.city else None
    if payload.onboarding_done is not None:
        user.onboarding_done = payload.onboarding_done
    else:
        user.onboarding_done = True

    db.commit()
    return build_me_response(_load_full_user(db, user_id))


def _delete_local_avatar_file(avatar_path: str | None) -> None:
    if not avatar_path or not avatar_path.startswith("/media/avatars/"):
        return
    filename = Path(avatar_path).name
    if not filename or filename in {".", ".."}:
        return
    target = Path(get_settings().media_dir) / "avatars" / filename
    try:
        if target.is_file():
            target.unlink()
    except OSError:
        pass


def set_avatar(
    db: Session,
    user_id: uuid.UUID,
    *,
    data: bytes,
    ext: str,
) -> MeResponse:
    user = _load_full_user(db, user_id)
    if user.profile is None:
        user.profile = Profile(
            user_id=user.id,
            display_name=user.email,
            preferences=default_preferences(),
        )
        db.add(user.profile)

    avatars_dir = Path(get_settings().media_dir) / "avatars"
    avatars_dir.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    (avatars_dir / filename).write_bytes(data)

    old_avatar = user.profile.avatar_path
    user.profile.avatar_path = f"/media/avatars/{filename}"
    db.commit()

    _delete_local_avatar_file(old_avatar)
    return build_me_response(_load_full_user(db, user_id))


def remove_avatar(db: Session, user_id: uuid.UUID) -> MeResponse:
    user = _load_full_user(db, user_id)
    if user.profile is not None and user.profile.avatar_path:
        old_avatar = user.profile.avatar_path
        user.profile.avatar_path = None
        db.commit()
        _delete_local_avatar_file(old_avatar)
    return build_me_response(_load_full_user(db, user_id))


def change_password(
    db: Session,
    user_id: uuid.UUID,
    current_password: str,
    new_password: str,
) -> None:
    user = db.scalar(select(User).where(User.id == user_id))
    if user is None:
        raise AppError(404, "USER_NOT_FOUND", "User not found.")

    if not verify_password(current_password, user.password_hash):
        raise AppError(
            400,
            "INCORRECT_PASSWORD",
            "Your current password is incorrect.",
            fields={"current_password": "Incorrect current password."},
        )

    user.password_hash = hash_password(new_password)
    now = utcnow()
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    db.commit()


def list_wants(db: Session, user_id: uuid.UUID) -> list[Want]:
    return list(
        db.scalars(
            select(Want).where(Want.user_id == user_id).order_by(Want.created_at.asc())
        ).all()
    )


def replace_wants(
    db: Session,
    user_id: uuid.UUID,
    items: list[WantItemSchema],
) -> list[Want]:
    db.execute(delete(Want).where(Want.user_id == user_id))
    created: list[Want] = []
    for item in items:
        row = Want(
            user_id=user_id,
            category=item.category,
            size=item.size.strip(),
            condition=item.condition,
        )
        db.add(row)
        created.append(row)
    db.commit()
    return list_wants(db, user_id)


def delete_account(db: Session, user_id: uuid.UUID) -> None:
    reason = _check_database_open_obligations(db, user_id)
    if reason is None:
        for checker in _obligation_checkers:
            reason = checker(db, user_id)
            if reason is not None:
                break

    if reason is not None:
        raise AppError(409, "OPEN_OBLIGATIONS_EXIST", reason)

    user = db.scalar(select(User).where(User.id == user_id))
    if user is None:
        raise AppError(404, "USER_NOT_FOUND", "User not found.")

    db.delete(user)
    db.commit()
