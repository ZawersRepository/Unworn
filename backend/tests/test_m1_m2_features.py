import re

from fastapi.testclient import TestClient

from app.services.emailer import InMemoryEmailer


def _register_and_login(
    client: TestClient,
    email: str,
    display_name: str,
    password: str = "StrongPassword123!",
) -> dict:
    reg = client.post(
        "/auth/register",
        json={"email": email, "password": password, "display_name": display_name},
    )
    assert reg.status_code == 201, reg.text
    login = client.post("/auth/login", json={"email": email, "password": password})
    assert login.status_code == 200, login.text
    me = client.get("/me")
    assert me.status_code == 200, me.text
    return me.json()


def _extract_token(body: str, marker: str) -> str:
    match = re.search(re.escape(marker) + r"([A-Za-z0-9\-_]+)", body)
    assert match is not None, f"Token marker {marker!r} not found in email body: {body!r}"
    return match.group(1)


def _create_verified_user(
    client: TestClient,
    emailer: InMemoryEmailer,
    email: str,
    display_name: str,
) -> dict:
    user = _register_and_login(client, email, display_name=display_name)
    token = emailer.sent[-1].token
    res = client.post("/auth/verify-email", json={"token": token})
    assert res.status_code == 200
    return user


def _create_listing(
    client: TestClient,
    *,
    title: str = "Linen Overshirt",
    status: str = "active",
    approximate_area: str | None = "F-7, Islamabad",
    photos: list[dict] | None = None,
    genuine_confirmed: bool = True,
) -> dict:
    if photos is None and status == "active":
        photos = [
            {"url": "/media/listings/front.jpg", "role": "front"},
            {"url": "/media/listings/back.jpg", "role": "back"},
        ]
    res = client.post(
        "/listings",
        json={
            "title": title,
            "description": "Soft washed linen shirt in great condition.",
            "category": "tops",
            "size": "M",
            "condition": "Like New",
            "accepts_swaps": True,
            "accepts_bids": True,
            "starting_bid": 20,
            "genuine_confirmed": genuine_confirmed,
            "approximate_area": approximate_area,
            "status": status,
            "photos": photos or [],
        },
    )
    assert res.status_code == 201, res.text
    return res.json()


def test_likes_and_wishlist_persistence(
    client: TestClient,
    emailer: InMemoryEmailer,
) -> None:
    seller = _create_verified_user(client, emailer, "seller@example.com", "Seller One")
    listing = _create_listing(client, title="Vintage Denim Jacket")

    # Seller cannot like or save own listing (FR-2-64, FR-2-76)
    assert client.post(f"/listings/{listing['id']}/like").status_code == 400
    assert client.post(f"/listings/{listing['id']}/wishlist").status_code == 400

    client.post("/auth/logout")
    _create_verified_user(client, emailer, "buyer@example.com", "Buyer One")

    # Like is idempotent and updates likes_count (FR-2-63, FR-2-65)
    r1 = client.post(f"/listings/{listing['id']}/like")
    assert r1.status_code == 200
    assert r1.json() == {"listing_id": listing["id"], "likes_count": 1, "is_liked": True}

    r2 = client.post(f"/listings/{listing['id']}/like")
    assert r2.status_code == 200
    assert r2.json()["likes_count"] == 1

    detail = client.get(f"/listings/{listing['id']}").json()
    assert detail["likes_count"] == 1
    assert detail["is_liked"] is True

    # Wishlist save is idempotent (FR-2-71, FR-2-75)
    w1 = client.post(f"/listings/{listing['id']}/wishlist")
    assert w1.status_code == 200
    assert w1.json()["is_saved"] is True
    w2 = client.post(f"/listings/{listing['id']}/wishlist")
    assert w2.status_code == 200

    wishlist = client.get("/me/wishlist").json()
    assert len(wishlist) == 1
    assert wishlist[0]["listing_id"] == listing["id"]
    assert wishlist[0]["is_available"] is True

    # Unlike decrements count
    ru = client.delete(f"/listings/{listing['id']}/like")
    assert ru.status_code == 200
    assert ru.json() == {"listing_id": listing["id"], "likes_count": 0, "is_liked": False}

    # Public wishlist isolation: seller's wishlist is empty (FR-2-73)
    client.post("/auth/logout")
    client.post("/auth/login", json={"email": "seller@example.com", "password": "StrongPassword123!"})
    assert client.get("/me/wishlist").json() == []

    # Delete listing -> buyer sees it marked unavailable in wishlist (FR-2-77)
    assert client.delete(f"/listings/{listing['id']}").status_code == 204
    client.post("/auth/logout")
    client.post("/auth/login", json={"email": "buyer@example.com", "password": "StrongPassword123!"})
    wishlist_after = client.get("/me/wishlist").json()
    assert len(wishlist_after) == 1
    assert wishlist_after[0]["is_available"] is False

    # Buyer can remove unavailable listing from wishlist (FR-2-72)
    assert client.delete(f"/listings/{listing['id']}/wishlist").status_code == 200
    assert client.get("/me/wishlist").json() == []


def test_listing_draft_save_edit_and_publish(
    client: TestClient,
    emailer: InMemoryEmailer,
) -> None:
    _create_verified_user(client, emailer, "drafter@example.com", "Drafter")

    # Draft allowed with 0 photos and without genuine confirmation
    draft = _create_listing(
        client,
        title="Draft Trench Coat",
        status="draft",
        photos=[],
        genuine_confirmed=False,
        approximate_area="Gulberg, Lahore",
    )
    assert draft["status"] == "draft"
    assert draft["approximate_area"] == "Gulberg, Lahore"

    # Draft hidden from browse
    browse = client.get("/listings").json()
    assert browse["total"] == 0

    # Edit draft and publish
    patched = client.patch(
        f"/listings/{draft['id']}",
        json={
            "title": "Updated Trench Coat",
            "status": "active",
            "genuine_confirmed": True,
            "photos": [
                {"url": "/media/listings/a.jpg", "role": "front"},
                {"url": "/media/listings/b.jpg", "role": "back"},
            ],
        },
    )
    assert patched.status_code == 200
    assert patched.json()["title"] == "Updated Trench Coat"
    assert patched.json()["status"] == "active"

    # Now visible in browse
    assert client.get("/listings").json()["total"] == 1


def test_public_profile_hides_email_and_returns_active_listings(
    client: TestClient,
    emailer: InMemoryEmailer,
) -> None:
    seller = _create_verified_user(client, emailer, "publicseller@example.com", "Amina Tariq")
    client.patch("/me/profile", json={"bio": "Natural fabrics.", "city": "Islamabad"})
    active = _create_listing(client, title="Cotton Kurta", status="active")
    _create_listing(client, title="Hidden Draft", status="draft", photos=[], genuine_confirmed=False)

    client.post("/auth/logout")
    res = client.get(f"/users/{seller['id']}")
    assert res.status_code == 200
    data = res.json()
    assert data["display_name"] == "Amina Tariq"
    assert data["bio"] == "Natural fabrics."
    assert data["city"] == "Islamabad"
    assert "email" not in data  # FR-1-29
    assert len(data["active_listings"]) == 1
    assert data["active_listings"][0]["id"] == active["id"]


def test_avatar_upload_and_removal(
    client: TestClient,
    emailer: InMemoryEmailer,
) -> None:
    _create_verified_user(client, emailer, "avatar@example.com", "Avatar User")

    # Reject disallowed MIME type (FR-1-23)
    bad = client.post(
        "/me/avatar",
        files={"file": ("doc.txt", b"hello", "text/plain")},
    )
    assert bad.status_code == 400
    assert bad.json()["code"] == "INVALID_IMAGE_TYPE"

    # Upload valid PNG
    ok = client.post(
        "/me/avatar",
        files={"file": ("pic.png", b"\x89PNG\r\n\x1a\n1234", "image/png")},
    )
    assert ok.status_code == 200
    avatar_path = ok.json()["profile"]["avatar_path"]
    assert avatar_path and avatar_path.startswith("/media/avatars/")

    # Remove avatar (FR-1-24)
    removed = client.delete("/me/avatar")
    assert removed.status_code == 200
    assert removed.json()["profile"]["avatar_path"] is None


def test_report_listing(
    client: TestClient,
    emailer: InMemoryEmailer,
) -> None:
    _create_verified_user(client, emailer, "owner@example.com", "Owner")
    listing = _create_listing(client, title="Wool Sweater")

    # Owner cannot report own listing
    own = client.post(
        f"/listings/{listing['id']}/report",
        json={"reason": "spam"},
    )
    assert own.status_code == 400

    client.post("/auth/logout")
    _create_verified_user(client, emailer, "reporter@example.com", "Reporter")

    res = client.post(
        f"/listings/{listing['id']}/report",
        json={"reason": "misleading_condition", "details": "Sleeve shows tearing."},
    )
    assert res.status_code == 201
    data = res.json()
    assert data["listing_id"] == listing["id"]
    assert data["reason"] == "misleading_condition"
    assert data["status"] == "open"
