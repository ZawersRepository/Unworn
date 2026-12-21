import uuid

from sqlalchemy import CheckConstraint, ForeignKey, Integer, String, UniqueConstraint, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class Wallet(Base):
    __tablename__ = "wallets"
    __table_args__ = (
        CheckConstraint("available >= 0", name="ck_wallets_available_non_negative"),
        CheckConstraint("held >= 0", name="ck_wallets_held_non_negative"),
        CheckConstraint("locked >= 0", name="ck_wallets_locked_non_negative"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    available: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    held: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    locked: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    user: Mapped["User"] = relationship(back_populates="wallet")  # type: ignore[name-defined]
    ledger_entries: Mapped[list["TokenLedger"]] = relationship(
        back_populates="wallet",
        cascade="all, delete-orphan",
        order_by="TokenLedger.created_at.desc()",
    )


class TokenLedger(Base):
    """Append-only token ledger. Never update rows after creation."""

    __tablename__ = "token_ledger"
    __table_args__ = (
        UniqueConstraint(
            "wallet_id",
            "type",
            "ref_type",
            "ref_id",
            name="uq_token_ledger_idempotency",
        ),
    )

    wallet_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("wallets.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    type: Mapped[str] = mapped_column(
        String(32), nullable=False
    )  # mall_handin_credit, hold, release, transfer_out, transfer_in, refund
    amount: Mapped[int] = mapped_column(Integer, nullable=False)
    ref_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    ref_id: Mapped[uuid.UUID | None] = mapped_column(Uuid(as_uuid=True), nullable=True)
    balance_after: Mapped[int] = mapped_column(Integer, nullable=False)

    wallet: Mapped["Wallet"] = relationship(back_populates="ledger_entries")
