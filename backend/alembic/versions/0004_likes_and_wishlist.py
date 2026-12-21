"""add listing_likes and wishlist_items tables

Revision ID: 0004_likes_and_wishlist
Revises: 0003_listings
Create Date: 2026-12-21 08:35:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0004_likes_and_wishlist"
down_revision: Union[str, None] = "0003_listings"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "listing_likes",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("listing_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["listing_id"], ["listings.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("listing_id", "user_id", name="uq_listing_likes_listing_user"),
    )
    op.create_index("ix_listing_likes_listing_id", "listing_likes", ["listing_id"], unique=False)
    op.create_index("ix_listing_likes_user_id", "listing_likes", ["user_id"], unique=False)

    op.create_table(
        "wishlist_items",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("listing_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["listing_id"], ["listings.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("listing_id", "user_id", name="uq_wishlist_items_listing_user"),
    )
    op.create_index("ix_wishlist_items_listing_id", "wishlist_items", ["listing_id"], unique=False)
    op.create_index("ix_wishlist_items_user_id", "wishlist_items", ["user_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_wishlist_items_user_id", table_name="wishlist_items")
    op.drop_index("ix_wishlist_items_listing_id", table_name="wishlist_items")
    op.drop_table("wishlist_items")
    op.drop_index("ix_listing_likes_user_id", table_name="listing_likes")
    op.drop_index("ix_listing_likes_listing_id", table_name="listing_likes")
    op.drop_table("listing_likes")
