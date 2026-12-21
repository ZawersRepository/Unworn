"""
Development-only, repeatable demo database seed script.

Usage (from backend/):
    .venv/bin/python -m app.seed_demo           # seed 6 demo users & 12 listings
    .venv/bin/python -m app.seed_demo --cleanup # remove ONLY @demo.unworn.local data
"""

from __future__ import annotations

import shutil
import sys
from pathlib import Path

from sqlalchemy import delete, select

from app.config import get_settings
from app.db import SessionLocal, utcnow
from app.models.listing import Listing, ListingPhoto
from app.models.user import Profile, User
from app.services.security import hash_password
from app.services.wallet import create_wallet

DEMO_EMAIL_DOMAIN = "@demo.unworn.local"
DEMO_PASSWORD = "DemoPassword123!"

DEMO_PHOTOS = (
    "corduroy-jacket.jpg",
    "ivory-kurta.jpg",
    "linen-overshirt.jpg",
    "oatmeal-cardigan.jpg",
    "selvedge-denim.jpg",
    "wool-trench.jpg",
)

DEMO_USERS = [
    {
        "email": f"amara{DEMO_EMAIL_DOMAIN}",
        "display_name": "Amara Khan",
        "bio": "Rotating campus staples and natural-fibre outerwear in Islamabad.",
        "preferences": {"categories": ["outerwear", "tops"], "sizes": ["S", "M"]},
    },
    {
        "email": f"zain{DEMO_EMAIL_DOMAIN}",
        "display_name": "Zain Raza",
        "bio": "Selvedge denim enthusiast. Happy to swap for relaxed-fit overshirts.",
        "preferences": {"categories": ["bottoms", "outerwear"], "sizes": ["M", "L", "32"]},
    },
    {
        "email": f"sara{DEMO_EMAIL_DOMAIN}",
        "display_name": "Sara Ahmed",
        "bio": "Minimal knitwear and traditional lawn pieces kept in careful condition.",
        "preferences": {"categories": ["dresses", "tops"], "sizes": ["S", "M"]},
    },
    {
        "email": f"bilal{DEMO_EMAIL_DOMAIN}",
        "display_name": "Bilal Tariq",
        "bio": "Clearing out vintage jackets and heavier winter layers before moving.",
        "preferences": {"categories": ["outerwear"], "sizes": ["L", "XL"]},
    },
    {
        "email": f"hira{DEMO_EMAIL_DOMAIN}",
        "display_name": "Hira Malik",
        "bio": "Neutral linen silhouettes, everyday kurtas and tailored trousers.",
        "preferences": {"categories": ["dresses", "bottoms"], "sizes": ["XS", "S", "M"]},
    },
    {
        "email": f"omar{DEMO_EMAIL_DOMAIN}",
        "display_name": "Omar Farooq",
        "bio": "Open to fair token bids and local F-10 / Blue Area handovers.",
        "preferences": {"categories": ["tops", "bottoms"], "sizes": ["M", "L"]},
    },
]

DEMO_LISTINGS = [
    {
        "seller_email": f"amara{DEMO_EMAIL_DOMAIN}",
        "title": "Stone Linen Overshirt",
        "description": "Breathable 100% linen overshirt in warm stone. Worn twice, no marks.",
        "category": "tops",
        "size": "M",
        "condition": "Like New",
        "colour": "Stone",
        "accepts_swaps": True,
        "accepts_bids": True,
        "starting_bid": 18,
        "approximate_area": "F-7 Markaz, Islamabad",
        "photos": ("linen-overshirt.jpg", "oatmeal-cardigan.jpg"),
    },
    {
        "seller_email": f"amara{DEMO_EMAIL_DOMAIN}",
        "title": "Double-Breasted Wool Trench",
        "description": "Structured camel wool-blend trench coat ideal for Islamabad winters.",
        "category": "outerwear",
        "size": "S",
        "condition": "Good",
        "colour": "Camel",
        "accepts_swaps": True,
        "accepts_bids": True,
        "starting_bid": 36,
        "approximate_area": "F-7 Markaz, Islamabad",
        "photos": ("wool-trench.jpg", "corduroy-jacket.jpg"),
    },
    {
        "seller_email": f"zain{DEMO_EMAIL_DOMAIN}",
        "title": "Indigo Selvedge Straight Jeans",
        "description": "14oz raw selvedge denim, straight leg. Light natural fading at hems.",
        "category": "bottoms",
        "size": "32",
        "condition": "Good",
        "colour": "Indigo",
        "accepts_swaps": True,
        "accepts_bids": True,
        "starting_bid": 26,
        "approximate_area": "F-10 Markaz, Islamabad",
        "photos": ("selvedge-denim.jpg", "linen-overshirt.jpg"),
    },
    {
        "seller_email": f"zain{DEMO_EMAIL_DOMAIN}",
        "title": "Tobacco Corduroy Chore Jacket",
        "description": "Heavyweight wide-wale corduroy jacket with deep front pockets.",
        "category": "outerwear",
        "size": "L",
        "condition": "Like New",
        "colour": "Brown",
        "accepts_swaps": True,
        "accepts_bids": False,
        "starting_bid": None,
        "approximate_area": "F-10 Markaz, Islamabad",
        "photos": ("corduroy-jacket.jpg", "wool-trench.jpg"),
    },
    {
        "seller_email": f"sara{DEMO_EMAIL_DOMAIN}",
        "title": "Ivory Embroidered Cotton Kurta",
        "description": "Soft hand-loom cotton kurta with subtle tonal neckline embroidery.",
        "category": "dresses",
        "size": "S",
        "condition": "New",
        "colour": "Ivory",
        "accepts_swaps": True,
        "accepts_bids": True,
        "starting_bid": 22,
        "approximate_area": "E-11, Islamabad",
        "photos": ("ivory-kurta.jpg", "linen-overshirt.jpg"),
    },
    {
        "seller_email": f"sara{DEMO_EMAIL_DOMAIN}",
        "title": "Oatmeal Merino Cardigan",
        "description": "Button-front oatmeal knit cardigan. Soft handfeel, zero pilling.",
        "category": "tops",
        "size": "M",
        "condition": "Like New",
        "colour": "Oatmeal",
        "accepts_swaps": False,
        "accepts_bids": True,
        "starting_bid": 20,
        "approximate_area": "E-11, Islamabad",
        "photos": ("oatmeal-cardigan.jpg", "linen-overshirt.jpg"),
    },
    {
        "seller_email": f"bilal{DEMO_EMAIL_DOMAIN}",
        "title": "Vintage Field Corduroy Jacket",
        "description": "Relaxed boxy fit corduroy outer layer, great for campus evenings.",
        "category": "outerwear",
        "size": "XL",
        "condition": "Fair",
        "colour": "Rust",
        "accepts_swaps": True,
        "accepts_bids": True,
        "starting_bid": 15,
        "approximate_area": "G-6, Islamabad",
        "photos": ("corduroy-jacket.jpg", "selvedge-denim.jpg"),
    },
    {
        "seller_email": f"bilal{DEMO_EMAIL_DOMAIN}",
        "title": "Belted Charcoal Wool Coat",
        "description": "Longline tailored wool coat with storm collar and lined interior.",
        "category": "outerwear",
        "size": "L",
        "condition": "Good",
        "colour": "Charcoal",
        "accepts_swaps": False,
        "accepts_bids": True,
        "starting_bid": 40,
        "approximate_area": "G-6, Islamabad",
        "photos": ("wool-trench.jpg", "corduroy-jacket.jpg"),
    },
    {
        "seller_email": f"hira{DEMO_EMAIL_DOMAIN}",
        "title": "Everyday Cream Linen Kurta",
        "description": "Minimalist straight-cut kurta for warm weather and studio days.",
        "category": "dresses",
        "size": "XS",
        "condition": "Like New",
        "colour": "Cream",
        "accepts_swaps": True,
        "accepts_bids": False,
        "starting_bid": None,
        "approximate_area": "I-8 Markaz, Islamabad",
        "photos": ("ivory-kurta.jpg", "oatmeal-cardigan.jpg"),
    },
    {
        "seller_email": f"hira{DEMO_EMAIL_DOMAIN}",
        "title": "Washed Indigo Tapered Jeans",
        "description": "Mid-rise selvedge blend jeans tailored to a clean ankle taper.",
        "category": "bottoms",
        "size": "28",
        "condition": "Good",
        "colour": "Blue",
        "accepts_swaps": True,
        "accepts_bids": True,
        "starting_bid": 19,
        "approximate_area": "I-8 Markaz, Islamabad",
        "photos": ("selvedge-denim.jpg", "ivory-kurta.jpg"),
    },
    {
        "seller_email": f"omar{DEMO_EMAIL_DOMAIN}",
        "title": "Relaxed Sand Overshirt",
        "description": "Crisp lightweight overshirt that layers easily over tees.",
        "category": "tops",
        "size": "L",
        "condition": "New",
        "colour": "Sand",
        "accepts_swaps": True,
        "accepts_bids": True,
        "starting_bid": 24,
        "approximate_area": "Blue Area, Islamabad",
        "photos": ("linen-overshirt.jpg", "corduroy-jacket.jpg"),
    },
    {
        "seller_email": f"omar{DEMO_EMAIL_DOMAIN}",
        "title": "Ribbed Oatmeal Crew Cardigan",
        "description": "Textured ribbed knit layer with tortoiseshell buttons.",
        "category": "tops",
        "size": "M",
        "condition": "Good",
        "colour": "Oatmeal",
        "accepts_swaps": True,
        "accepts_bids": True,
        "starting_bid": 16,
        "approximate_area": "Saddar, Rawalpindi",
        "photos": ("oatmeal-cardigan.jpg", "wool-trench.jpg"),
    },
]


def _copy_demo_photos() -> None:
    settings = get_settings()
    repo_root = Path(__file__).resolve().parents[2]
    src_dir = repo_root / "frontend" / "public" / "demo"
    dst_dir = Path(settings.media_dir) / "listings" / "demo"
    dst_dir.mkdir(parents=True, exist_ok=True)
    for name in DEMO_PHOTOS:
        src = src_dir / name
        dst = dst_dir / name
        if src.exists() and not dst.exists():
            shutil.copy2(src, dst)


def seed_demo() -> None:
    settings = get_settings()
    if settings.env.lower() in {"prod", "production"}:
        raise RuntimeError("Refusing to seed demo data in a production environment.")

    _copy_demo_photos()
    now = utcnow()
    created_users = 0
    created_listings = 0

    with SessionLocal() as db:
        users_by_email: dict[str, User] = {}
        for item in DEMO_USERS:
            user = db.scalar(select(User).where(User.email == item["email"]))
            if user is None:
                user = User(
                    email=item["email"],
                    password_hash=hash_password(DEMO_PASSWORD),
                    status="active",
                    role="user",
                    onboarding_done=True,
                )
                db.add(user)
                db.flush()
                db.add(
                    Profile(
                        user_id=user.id,
                        display_name=item["display_name"],
                        bio=item["bio"],
                        preferences=item["preferences"],
                    )
                )
                create_wallet(db, user.id)
                created_users += 1
            users_by_email[item["email"]] = user

        for item in DEMO_LISTINGS:
            seller = users_by_email[item["seller_email"]]
            exists = db.scalar(
                select(Listing.id).where(
                    Listing.seller_id == seller.id,
                    Listing.title == item["title"],
                )
            )
            if exists is not None:
                continue

            listing = Listing(
                seller_id=seller.id,
                title=item["title"],
                description=item["description"],
                category=item["category"],
                size=item["size"],
                condition=item["condition"],
                colour=item["colour"],
                status="active",
                accepts_swaps=item["accepts_swaps"],
                accepts_bids=item["accepts_bids"],
                starting_bid=item["starting_bid"],
                genuine_confirmed=True,
                approximate_area=item["approximate_area"],
                published_at=now,
            )
            db.add(listing)
            db.flush()

            front_name, back_name = item["photos"]
            db.add_all(
                [
                    ListingPhoto(
                        listing_id=listing.id,
                        url=f"/media/listings/demo/{front_name}",
                        role="front",
                        position=0,
                    ),
                    ListingPhoto(
                        listing_id=listing.id,
                        url=f"/media/listings/demo/{back_name}",
                        role="back",
                        position=1,
                    ),
                ]
            )
            created_listings += 1

        db.commit()

    print(
        f"Demo seed complete: {created_users} new users, {created_listings} new listings "
        f"(total defined: {len(DEMO_USERS)} users, {len(DEMO_LISTINGS)} listings)."
    )


def cleanup_demo() -> None:
    settings = get_settings()
    if settings.env.lower() in {"prod", "production"}:
        raise RuntimeError("Refusing to run demo cleanup in a production environment.")

    with SessionLocal() as db:
        result = db.execute(
            delete(User).where(User.email.like(f"%{DEMO_EMAIL_DOMAIN}"))
        )
        db.commit()
    print(f"Demo cleanup complete: removed {result.rowcount or 0} demo user account(s).")


if __name__ == "__main__":
    if "--cleanup" in sys.argv[1:]:
        cleanup_demo()
    else:
        seed_demo()
