from datetime import timedelta
import uuid

from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.config import get_settings
from app.db import utcnow
from app.errors import AppError
from app.models.user import EmailToken, Profile, RefreshToken, User, default_preferences
from app.services.emailer import Emailer
from app.services.security import (
    create_access_token,
    ensure_utc,
    generate_opaque_token,
    hash_password,
    hash_token,
    password_needs_rehash,
    verify_password,
)
from app.services.wallet import create_wallet


def normalize_email(email: str) -> str:
    return email.strip().lower()


def _create_email_token(
    db: Session,
    user_id: uuid.UUID,
    token_type: str,
    hours_valid: int,
) -> str:
    now = utcnow()
    # Invalidate prior unused tokens of the same type for hygiene
    db.execute(
        update(EmailToken)
        .where(
            EmailToken.user_id == user_id,
            EmailToken.type == token_type,
            EmailToken.used_at.is_(None),
        )
        .values(used_at=now)
    )
    raw = generate_opaque_token()
    db.add(
        EmailToken(
            user_id=user_id,
            type=token_type,
            token_hash=hash_token(raw),
            expires_at=now + timedelta(hours=hours_valid),
        )
    )
    return raw


def _issue_refresh_token(db: Session, user_id: uuid.UUID) -> tuple[str, RefreshToken]:
    settings = get_settings()
    raw = generate_opaque_token()
    record = RefreshToken(
        user_id=user_id,
        token_hash=hash_token(raw),
        expires_at=utcnow() + timedelta(days=settings.refresh_token_expire_days),
    )
    db.add(record)
    db.flush()
    return raw, record


def register_user(
    db: Session,
    emailer: Emailer,
    *,
    email: str,
    password: str,
    display_name: str,
) -> tuple[User, int]:
    settings = get_settings()
    norm_email = normalize_email(email)

    existing = db.scalar(select(User.id).where(User.email == norm_email))
    if existing is not None:
        raise AppError(
            409,
            "EMAIL_ALREADY_EXISTS",
            "An account with this email already exists.",
            fields={"email": "An account with this email already exists."},
        )

    user = User(
        email=norm_email,
        password_hash=hash_password(password),
        status="active",
        role="user",
        onboarding_done=False,
    )
    db.add(user)
    db.flush()

    profile = Profile(
        user_id=user.id,
        display_name=display_name.strip(),
        preferences=default_preferences(),
    )
    db.add(profile)

    wallet = create_wallet(db, user.id)
    raw_verify_token = _create_email_token(
        db,
        user.id,
        "verify",
        settings.email_verify_token_hours,
    )

    db.commit()
    db.refresh(user)

    emailer.send_verification_email(user.email, profile.display_name, raw_verify_token)
    return user, wallet.locked


def verify_email_token(db: Session, raw_token: str) -> None:
    token_hash = hash_token(raw_token)
    record = db.scalar(
        select(EmailToken).where(
            EmailToken.token_hash == token_hash,
            EmailToken.type == "verify",
        )
    )
    now = utcnow()
    if (
        record is None
        or record.used_at is not None
        or ensure_utc(record.expires_at) <= now
    ):
        raise AppError(
            400,
            "INVALID_VERIFICATION_TOKEN",
            "This verification link is invalid or has expired.",
        )

    user = db.scalar(select(User).where(User.id == record.user_id))
    if user is None:
        raise AppError(404, "USER_NOT_FOUND", "User account no longer exists.")

    record.used_at = now
    if user.email_verified_at is None:
        user.email_verified_at = now
    db.commit()


def resend_verification(db: Session, emailer: Emailer, email: str) -> None:
    settings = get_settings()
    norm_email = normalize_email(email)
    user = db.scalar(
        select(User).options(joinedload(User.profile)).where(User.email == norm_email)
    )
    if user is None or user.email_verified_at is not None or user.status != "active":
        return

    raw_token = _create_email_token(db, user.id, "verify", settings.email_verify_token_hours)
    db.commit()
    display_name = user.profile.display_name if user.profile else user.email
    emailer.send_verification_email(user.email, display_name, raw_token)


def login_user(
    db: Session,
    *,
    email: str,
    password: str,
) -> tuple[User, str, str]:
    norm_email = normalize_email(email)
    user = db.scalar(
        select(User).options(joinedload(User.profile)).where(User.email == norm_email)
    )
    if user is None or not verify_password(password, user.password_hash):
        raise AppError(
            401,
            "INVALID_CREDENTIALS",
            "Email or password is incorrect.",
        )

    if user.status != "active":
        raise AppError(
            403,
            "ACCOUNT_SUSPENDED",
            "This account is suspended. Please contact support.",
        )

    if password_needs_rehash(user.password_hash):
        user.password_hash = hash_password(password)

    access_token = create_access_token(user.id, user.role)
    raw_refresh, _ = _issue_refresh_token(db, user.id)
    db.commit()
    return user, access_token, raw_refresh


def logout_user(db: Session, raw_refresh_token: str | None) -> None:
    if not raw_refresh_token:
        return
    token_hash = hash_token(raw_refresh_token)
    record = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    if record is not None and record.revoked_at is None:
        record.revoked_at = utcnow()
        db.commit()


def refresh_session(db: Session, raw_refresh_token: str | None) -> tuple[User, str, str]:
    if not raw_refresh_token:
        raise AppError(401, "MISSING_REFRESH_TOKEN", "Session expired. Please sign in again.")

    token_hash = hash_token(raw_refresh_token)
    record = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    if record is None:
        raise AppError(401, "INVALID_REFRESH_TOKEN", "Invalid session. Please sign in again.")

    now = utcnow()
    if record.revoked_at is not None or record.replaced_by is not None:
        # Replay / token reuse detected: revoke the entire active token family for this user.
        db.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == record.user_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        db.commit()
        raise AppError(
            401,
            "REFRESH_TOKEN_REUSED",
            "Session security check failed. Please sign in again.",
        )

    if ensure_utc(record.expires_at) <= now:
        record.revoked_at = now
        db.commit()
        raise AppError(401, "REFRESH_TOKEN_EXPIRED", "Session expired. Please sign in again.")

    user = db.scalar(
        select(User).options(joinedload(User.profile)).where(User.id == record.user_id)
    )
    if user is None or user.status != "active":
        raise AppError(401, "USER_INACTIVE", "Account unavailable. Please sign in again.")

    new_raw_refresh, new_record = _issue_refresh_token(db, user.id)
    record.revoked_at = now
    record.replaced_by = new_record.id
    access_token = create_access_token(user.id, user.role)
    db.commit()
    return user, access_token, new_raw_refresh


def request_password_reset(db: Session, emailer: Emailer, email: str) -> None:
    settings = get_settings()
    norm_email = normalize_email(email)
    user = db.scalar(
        select(User).options(joinedload(User.profile)).where(User.email == norm_email)
    )
    if user is None or user.status != "active":
        return

    raw_token = _create_email_token(
        db, user.id, "reset", settings.password_reset_token_hours
    )
    db.commit()
    display_name = user.profile.display_name if user.profile else user.email
    emailer.send_password_reset_email(user.email, display_name, raw_token)


def reset_password(db: Session, raw_token: str, new_password: str) -> None:
    token_hash = hash_token(raw_token)
    record = db.scalar(
        select(EmailToken).where(
            EmailToken.token_hash == token_hash,
            EmailToken.type == "reset",
        )
    )
    now = utcnow()
    if (
        record is None
        or record.used_at is not None
        or ensure_utc(record.expires_at) <= now
    ):
        raise AppError(
            400,
            "INVALID_RESET_TOKEN",
            "This password reset link is invalid or has expired.",
        )

    user = db.scalar(select(User).where(User.id == record.user_id))
    if user is None:
        raise AppError(404, "USER_NOT_FOUND", "User account no longer exists.")

    user.password_hash = hash_password(new_password)
    record.used_at = now

    # Revoke active refresh tokens after password reset
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    db.commit()
