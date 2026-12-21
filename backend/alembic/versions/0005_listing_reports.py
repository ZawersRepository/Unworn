"""add listing_reports table

Revision ID: 0005_listing_reports
Revises: 0004_likes_and_wishlist
Create Date: 2026-12-21 08:45:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0005_listing_reports"
down_revision: Union[str, None] = "0004_likes_and_wishlist"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "listing_reports",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("listing_id", sa.Uuid(), nullable=False),
        sa.Column("reporter_id", sa.Uuid(), nullable=False),
        sa.Column("reason", sa.String(length=40), nullable=False),
        sa.Column("details", sa.String(length=500), nullable=True),
        sa.Column("status", sa.String(length=24), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["listing_id"], ["listings.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["reporter_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_listing_reports_listing_id", "listing_reports", ["listing_id"], unique=False)
    op.create_index("ix_listing_reports_reporter_id", "listing_reports", ["reporter_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_listing_reports_reporter_id", table_name="listing_reports")
    op.drop_index("ix_listing_reports_listing_id", table_name="listing_reports")
    op.drop_table("listing_reports")
