"""add token_ledger idempotency constraint

Revision ID: 0002_token_ledger_idempotency
Revises: 0001_module1_initial
Create Date: 2026-12-20 23:15:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "0002_token_ledger_idempotency"
down_revision: Union[str, None] = "0001_module1_initial"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_unique_constraint(
        "uq_token_ledger_idempotency",
        "token_ledger",
        ["wallet_id", "type", "ref_type", "ref_id"],
    )


def downgrade() -> None:
    op.drop_constraint(
        "uq_token_ledger_idempotency",
        "token_ledger",
        type_="unique",
    )
