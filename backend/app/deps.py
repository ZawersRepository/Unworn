import uuid

from fastapi import Depends, Request
import jwt
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db
from app.errors import AppError
from app.models.user import User
from app.services.emailer import Emailer, MailpitSMTPEmailer
from app.services.security import decode_access_token
from app.services.turnstile import CloudflareTurnstileVerifier, TurnstileVerifier

ACCESS_COOKIE_NAME = "access_token"
REFRESH_COOKIE_NAME = "refresh_token"


def get_emailer() -> Emailer:
    return MailpitSMTPEmailer()


def get_turnstile_verifier() -> TurnstileVerifier:
    return CloudflareTurnstileVerifier()


def verify_turnstile(
    request: Request,
    verifier: TurnstileVerifier = Depends(get_turnstile_verifier),
) -> None:
    """
    Dependency verifying Turnstile token from X-Turnstile-Token header when present,
    or allowing route handlers to pass payload.turnstile_token explicitly.
    When TURNSTILE_ENABLED=false, Cloudflare test secret key is used and always passes (STUB).
    """
    header_token = request.headers.get("X-Turnstile-Token")
    remote_ip = request.client.host if request.client else None
    # Note: if JSON body carries turnstile_token, routes can also pass it via verify_turnstile_token;
    # when TURNSTILE_ENABLED=false this always succeeds without reading body twice.
    from app.config import get_settings

    if not get_settings().turnstile_enabled:
        verifier.verify(header_token, remote_ip=remote_ip)
    elif header_token:
        verifier.verify(header_token, remote_ip=remote_ip)


def current_user(
    request: Request,
    db: Session = Depends(get_db),
) -> User:
    token = request.cookies.get(ACCESS_COOKIE_NAME)
    if not token:
        raise AppError(401, "UNAUTHORIZED", "Authentication required.")

    try:
        payload = decode_access_token(token)
        if payload.get("type") != "access":
            raise ValueError("Invalid token type")
        user_id = uuid.UUID(str(payload["sub"]))
    except (jwt.PyJWTError, ValueError, KeyError) as exc:
        raise AppError(401, "INVALID_TOKEN", "Session expired or invalid.") from exc

    user = db.scalar(select(User).where(User.id == user_id))
    if user is None:
        raise AppError(401, "USER_NOT_FOUND", "Session user no longer exists.")
    if user.status != "active":
        raise AppError(403, "ACCOUNT_SUSPENDED", "This account is suspended.")
    return user


def optional_current_user(
    request: Request,
    db: Session = Depends(get_db),
) -> User | None:
    token = request.cookies.get(ACCESS_COOKIE_NAME)
    if not token:
        return None
    try:
        payload = decode_access_token(token)
        if payload.get("type") != "access":
            return None
        user_id = uuid.UUID(str(payload["sub"]))
    except (jwt.PyJWTError, ValueError, KeyError):
        return None

    user = db.scalar(select(User).where(User.id == user_id))
    if user is None or user.status != "active":
        return None
    return user


def require_verified(user: User = Depends(current_user)) -> User:
    if user.email_verified_at is None:
        raise AppError(
            403,
            "EMAIL_NOT_VERIFIED",
            "Please verify your email address before listing or bidding.",
        )
    return user


def require_admin(user: User = Depends(current_user)) -> User:
    if user.role != "admin":
        raise AppError(403, "FORBIDDEN", "Administrator access required.")
    return user
