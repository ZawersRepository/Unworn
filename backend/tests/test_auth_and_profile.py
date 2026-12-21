from datetime import timedelta
import uuid

from fastapi import Depends
from fastapi.testclient import TestClient
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.db import utcnow
from app.deps import require_admin, require_verified
from app.main import app
from app.models.settings import Setting
from app.models.user import EmailToken, User
from app.models.wallet import TokenLedger, Wallet
from app.services.emailer import InMemoryEmailer
from app.services.profile import register_obligation_checker
from app.services.security import hash_token


def _register(client: TestClient, email: str = "amara@example.com", name: str = "Amara Khan"):
    return client.post(
        "/auth/register",
        json={
            "email": email,
            "password": "StrongPassword!123",
            "display_name": name,
        },
    )


def test_register_creates_user_profile_zero_wallet_and_sends_email(
    client: TestClient, db_session: Session, emailer: InMemoryEmailer
) -> None:
    resp = _register(client)
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["email"] == "amara@example.com"
    assert body["email_verified"] is False
    assert body["wallet_locked"] == 0
    assert body["email_stub"] is True

    user = db_session.scalar(select(User).where(User.email == "amara@example.com"))
    assert user is not None
    assert user.password_hash.startswith("$argon2id$")

    wallet = db_session.scalar(select(Wallet).where(Wallet.user_id == user.id))
    assert wallet is not None
    assert wallet.available == 0
    assert wallet.held == 0
    assert wallet.locked == 0

    ledger = db_session.scalars(
        select(TokenLedger).where(TokenLedger.wallet_id == wallet.id)
    ).all()
    assert len(ledger) == 0
    assert wallet.available + wallet.held + wallet.locked == 0

    assert len(emailer.sent) == 1
    assert emailer.sent[0].kind == "verify"
    assert emailer.sent[0].to == "amara@example.com"


def test_duplicate_email_returns_409_error_envelope(client: TestClient) -> None:
    first = _register(client, email="dup@example.com")
    assert first.status_code == 201

    second = _register(client, email="  DUP@example.com ")
    assert second.status_code == 409
    body = second.json()
    assert body["code"] == "EMAIL_ALREADY_EXISTS"
    assert body["fields"]["email"]


def test_verify_email_flow_and_resend(
    client: TestClient, db_session: Session, emailer: InMemoryEmailer
) -> None:
    _register(client, email="verify@example.com")
    token_1 = emailer.sent[-1].token

    resend_resp = client.post("/auth/resend-verification", json={"email": "verify@example.com"})
    assert resend_resp.status_code == 200
    assert len(emailer.sent) == 2
    token_2 = emailer.sent[-1].token

    # Superseded token must fail
    old_resp = client.post("/auth/verify-email", json={"token": token_1})
    assert old_resp.status_code == 400
    assert old_resp.json()["code"] == "INVALID_VERIFICATION_TOKEN"

    # Latest token succeeds
    ok_resp = client.post("/auth/verify-email", json={"token": token_2})
    assert ok_resp.status_code == 200

    user = db_session.scalar(select(User).where(User.email == "verify@example.com"))
    assert user is not None
    assert user.email_verified_at is not None

    # Reusing the same token must fail
    reuse_resp = client.post("/auth/verify-email", json={"token": token_2})
    assert reuse_resp.status_code == 400


def test_login_allows_unverified_and_dependency_guards_work(
    client: TestClient, db_session: Session, emailer: InMemoryEmailer
) -> None:
    @app.get("/_test/verified-only")
    def _verified_route(u: User = Depends(require_verified)) -> dict[str, str]:
        return {"id": str(u.id)}

    @app.get("/_test/admin-only")
    def _admin_route(u: User = Depends(require_admin)) -> dict[str, str]:
        return {"id": str(u.id)}

    try:
        _register(client, email="sara@example.com", name="Sara Ali")
        login_resp = client.post(
            "/auth/login",
            json={"email": "sara@example.com", "password": "StrongPassword!123"},
        )
        assert login_resp.status_code == 200
        assert login_resp.json()["email_verified"] is False

        # Cookies must be httpOnly and SameSite=lax
        set_cookie_headers = login_resp.headers.get_list("set-cookie")
        joined_cookies = "\n".join(set_cookie_headers).lower()
        assert "access_token=" in joined_cookies
        assert "refresh_token=" in joined_cookies
        assert "httponly" in joined_cookies
        assert "samesite=lax" in joined_cookies

        me_resp = client.get("/me")
        assert me_resp.status_code == 200
        me = me_resp.json()
        assert me["email_verified"] is False
        assert me["wallet"]["locked"] == 0

        # Unverified user blocked from require_verified route
        blocked = client.get("/_test/verified-only")
        assert blocked.status_code == 403
        assert blocked.json()["code"] == "EMAIL_NOT_VERIFIED"

        # Verify email and retry
        verify_token = emailer.sent[-1].token
        assert client.post("/auth/verify-email", json={"token": verify_token}).status_code == 200

        allowed = client.get("/_test/verified-only")
        assert allowed.status_code == 200

        # Normal user blocked from admin route
        non_admin = client.get("/_test/admin-only")
        assert non_admin.status_code == 403
        assert non_admin.json()["code"] == "FORBIDDEN"

        user = db_session.scalar(select(User).where(User.email == "sara@example.com"))
        assert user is not None
        user.role = "admin"
        db_session.commit()
        # Re-login to refresh JWT role claim
        assert (
            client.post(
                "/auth/login",
                json={"email": "sara@example.com", "password": "StrongPassword!123"},
            ).status_code
            == 200
        )
        assert client.get("/_test/admin-only").status_code == 200
    finally:
        app.router.routes = [
            r for r in app.router.routes if getattr(r, "path", "") not in {"/_test/verified-only", "/_test/admin-only"}
        ]


def test_refresh_token_rotation_and_replay_revokes_family(client: TestClient) -> None:
    _register(client, email="rotate@example.com")
    login_resp = client.post(
        "/auth/login",
        json={"email": "rotate@example.com", "password": "StrongPassword!123"},
    )
    assert login_resp.status_code == 200
    initial_refresh = client.cookies.get("refresh_token")
    assert initial_refresh

    refresh_1 = client.post("/auth/refresh")
    assert refresh_1.status_code == 200
    rotated_refresh = client.cookies.get("refresh_token")
    assert rotated_refresh
    assert rotated_refresh != initial_refresh

    # Simulate stolen old refresh token replay
    client.cookies.set("refresh_token", initial_refresh)
    replay_resp = client.post("/auth/refresh")
    assert replay_resp.status_code == 401
    assert replay_resp.json()["code"] == "REFRESH_TOKEN_REUSED"

    # Even the newer rotated token should now be revoked
    client.cookies.set("refresh_token", rotated_refresh)
    after_replay = client.post("/auth/refresh")
    assert after_replay.status_code == 401


def test_forgot_and_reset_password_and_profile_wants(
    client: TestClient, db_session: Session, emailer: InMemoryEmailer
) -> None:
    _register(client, email="zara@example.com", name="Zara Noor")
    assert client.post("/auth/forgot-password", json={"email": "zara@example.com"}).status_code == 200
    reset_token = emailer.sent[-1].token
    assert emailer.sent[-1].kind == "reset"

    reset_resp = client.post(
        "/auth/reset-password",
        json={"token": reset_token, "new_password": "NewStrongPassword!456"},
    )
    assert reset_resp.status_code == 200

    # Old password fails, new password succeeds
    bad_login = client.post(
        "/auth/login",
        json={"email": "zara@example.com", "password": "StrongPassword!123"},
    )
    assert bad_login.status_code == 401

    ok_login = client.post(
        "/auth/login",
        json={"email": "zara@example.com", "password": "NewStrongPassword!456"},
    )
    assert ok_login.status_code == 200

    # Update profile & onboarding preferences
    patch_profile = client.patch(
        "/me/profile",
        json={"display_name": "Zara N.", "bio": "Linen & vintage outerwear.", "city": "Lahore"},
    )
    assert patch_profile.status_code == 200
    assert patch_profile.json()["profile"]["city"] == "Lahore"

    patch_prefs = client.patch(
        "/me/preferences",
        json={
            "categories": ["tops", "outerwear"],
            "sizes": ["S", "M"],
            "style_tags": ["minimal", "linen"],
            "onboarding_done": True,
        },
    )
    assert patch_prefs.status_code == 200
    assert patch_prefs.json()["onboarding_done"] is True
    assert patch_prefs.json()["profile"]["preferences"]["categories"] == ["tops", "outerwear"]

    # Wants GET & PUT
    put_wants = client.put(
        "/me/wants",
        json={
            "items": [
                {"category": "outerwear", "size": "M", "condition": "good"},
                {"category": "tops", "size": "S", "condition": "like_new"},
            ]
        },
    )
    assert put_wants.status_code == 200
    assert len(put_wants.json()["items"]) == 2

    get_wants = client.get("/me/wants")
    assert get_wants.status_code == 200
    assert len(get_wants.json()["items"]) == 2

    # Expired reset token rejected
    expired_raw = "expired_token_value_1234567890"
    user = db_session.scalar(select(User).where(User.email == "zara@example.com"))
    assert user is not None
    db_session.add(
        EmailToken(
            user_id=user.id,
            type="reset",
            token_hash=hash_token(expired_raw),
            expires_at=utcnow() - timedelta(minutes=5),
        )
    )
    db_session.commit()
    expired_resp = client.post(
        "/auth/reset-password",
        json={"token": expired_raw, "new_password": "AnotherPassword!789"},
    )
    assert expired_resp.status_code == 400


def test_delete_me_guard_returns_409_when_open_obligation_exists_and_succeeds_when_clear(
    client: TestClient, db_session: Session
) -> None:
    _register(client, email="deleteguard@example.com")
    assert (
        client.post(
            "/auth/login",
            json={"email": "deleteguard@example.com", "password": "StrongPassword!123"},
        ).status_code
        == 200
    )

    # Simulate an active bid/swap/exchange obligation via registered hook
    def _mock_open_bid(_db: Session, _uid: uuid.UUID) -> str | None:
        return "You have an active bid. Withdraw it before deleting your account."

    register_obligation_checker(_mock_open_bid)
    blocked = client.delete("/me")
    assert blocked.status_code == 409
    assert blocked.json()["code"] == "OPEN_OBLIGATIONS_EXIST"

    # Also test direct SQL table inspection for open exchange (Module 4 table shape)
    from app.services.profile import clear_obligation_checkers

    clear_obligation_checkers()
    user = db_session.scalar(select(User).where(User.email == "deleteguard@example.com"))
    assert user is not None
    db_session.execute(
        text(
            "CREATE TABLE exchanges (id TEXT PRIMARY KEY, seller_id TEXT, buyer_id TEXT, status TEXT)"
        )
    )
    db_session.execute(
        text(
            "INSERT INTO exchanges (id, seller_id, buyer_id, status) "
            "VALUES ('ex1', :uid, 'other', 'awaiting_handover')"
        ),
        {"uid": str(user.id)},
    )
    db_session.commit()

    blocked_by_exchange = client.delete("/me")
    assert blocked_by_exchange.status_code == 409

    # Resolve the exchange -> DELETE /me should now succeed
    db_session.execute(text("UPDATE exchanges SET status = 'completed' WHERE id = 'ex1'"))
    db_session.commit()

    deleted = client.delete("/me")
    assert deleted.status_code == 200
    assert db_session.scalar(select(User).where(User.email == "deleteguard@example.com")) is None


def test_unverified_user_can_create_listing_and_it_is_publicly_browsable(
    client: TestClient, db_session: Session
) -> None:
    registered = _register(client, email="listing@example.com", name="Listing Seller")
    assert registered.status_code == 201

    login = client.post(
        "/auth/login",
        json={"email": "listing@example.com", "password": "StrongPassword!123"},
    )
    assert login.status_code == 200

    created = client.post(
        "/listings",
        json={
            "title": "Persistent Market Cardigan",
            "description": "A persisted cardigan for marketplace recovery testing.",
            "category": "tops",
            "size": "M",
            "condition": "Good",
            "colour": "Oatmeal",
            "accepts_swaps": True,
            "accepts_bids": True,
            "starting_bid": 20,
            "genuine_confirmed": True,
            "approximate_area": "Islamabad",
            "status": "active",
            "photos": [
                {"url": "/media/listings/test-front.jpg", "role": "front"},
                {"url": "/media/listings/test-back.jpg", "role": "back"},
            ],
        },
    )
    assert created.status_code == 201, created.text
    listing_id = created.json()["id"]

    client.post("/auth/logout")

    browse = client.get("/listings?q=Persistent&category=tops&size=M&condition=Good")
    assert browse.status_code == 200
    assert browse.json()["total"] >= 1
    assert any(item["id"] == listing_id for item in browse.json()["items"])

    detail = client.get(f"/listings/{listing_id}")
    assert detail.status_code == 200
    assert detail.json()["title"] == "Persistent Market Cardigan"
    assert len(detail.json()["photos"]) == 2

    db_session.expire_all()
    mine_login = client.post(
        "/auth/login",
        json={"email": "listing@example.com", "password": "StrongPassword!123"},
    )
    assert mine_login.status_code == 200
    mine = client.get("/listings/mine")
    assert mine.status_code == 200
    assert any(item["id"] == listing_id for item in mine.json())
