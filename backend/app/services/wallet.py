import uuid

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.errors import AppError
from app.models.wallet import TokenLedger, Wallet

# Token ledger types. Subscription entitlements are kept completely separate
# from token accounting and must never be recorded in TokenLedger.
CREDIT_TYPES = frozenset({"mall_handin_credit", "transfer_in", "refund"})
DEBIT_TYPES = frozenset({"transfer_out"})
STAFF_ROLES = frozenset({"staff", "admin"})


def _lock_wallet_for_user(db: Session, user_id: uuid.UUID) -> Wallet:
    wallet = db.scalar(
        select(Wallet).where(Wallet.user_id == user_id).with_for_update()
    )
    if wallet is None:
        raise AppError(404, "WALLET_NOT_FOUND", "Wallet not found for user.")
    return wallet


def _total_balance(wallet: Wallet) -> int:
    return wallet.available + wallet.held + wallet.locked


def _ensure_no_duplicate(
    db: Session,
    wallet_id: uuid.UUID,
    tx_type: str,
    ref_type: str,
    ref_id: uuid.UUID,
) -> None:
    existing = db.scalar(
        select(TokenLedger.id).where(
            TokenLedger.wallet_id == wallet_id,
            TokenLedger.type == tx_type,
            TokenLedger.ref_type == ref_type,
            TokenLedger.ref_id == ref_id,
        )
    )
    if existing is not None:
        raise AppError(409, "DUPLICATE_TRANSACTION", "Duplicate token transaction.")


def create_wallet(db: Session, user_id: uuid.UUID) -> Wallet:
    """Create a user's zero-balance wallet inside the caller's DB transaction."""
    existing = db.scalar(
        select(Wallet).where(Wallet.user_id == user_id).with_for_update()
    )
    if existing is not None:
        return existing

    wallet = Wallet(user_id=user_id, available=0, held=0, locked=0)
    db.add(wallet)
    db.flush()
    return wallet


def credit_mall_handin(
    db: Session,
    user_id: uuid.UUID,
    *,
    amount: int,
    handin_id: uuid.UUID,
    staff_role: str,
) -> Wallet:
    """
    Credit tokens for a staff-confirmed Mall hand-in inside the caller's DB transaction.
    """
    if staff_role not in STAFF_ROLES:
        raise AppError(
            403,
            "UNAUTHORIZED_CREDIT",
            "Only staff or admin may confirm Mall hand-in credits.",
        )
    if amount <= 0:
        raise AppError(400, "INVALID_AMOUNT", "Credit amount must be positive.")

    wallet = _lock_wallet_for_user(db, user_id)
    _ensure_no_duplicate(db, wallet.id, "mall_handin_credit", "mall_handin", handin_id)

    wallet.available += amount
    db.add(
        TokenLedger(
            wallet_id=wallet.id,
            type="mall_handin_credit",
            amount=amount,
            ref_type="mall_handin",
            ref_id=handin_id,
            balance_after=_total_balance(wallet),
        )
    )
    try:
        db.flush()
    except IntegrityError as exc:
        raise AppError(409, "DUPLICATE_TRANSACTION", "Duplicate token transaction.") from exc
    return wallet


def debit_tokens(
    db: Session,
    user_id: uuid.UUID,
    *,
    amount: int,
    tx_type: str,
    ref_type: str,
    ref_id: uuid.UUID,
) -> Wallet:
    """Debit available tokens atomically and append a negative ledger entry."""
    if tx_type not in DEBIT_TYPES:
        raise AppError(400, "INVALID_TRANSACTION_TYPE", "Unsupported debit transaction type.")
    if amount <= 0:
        raise AppError(400, "INVALID_AMOUNT", "Debit amount must be positive.")

    wallet = _lock_wallet_for_user(db, user_id)
    _ensure_no_duplicate(db, wallet.id, tx_type, ref_type, ref_id)

    if wallet.available < amount:
        raise AppError(409, "INSUFFICIENT_BALANCE", "Insufficient available tokens.")

    wallet.available -= amount
    db.add(
        TokenLedger(
            wallet_id=wallet.id,
            type=tx_type,
            amount=-amount,
            ref_type=ref_type,
            ref_id=ref_id,
            balance_after=_total_balance(wallet),
        )
    )
    try:
        db.flush()
    except IntegrityError as exc:
        raise AppError(409, "DUPLICATE_TRANSACTION", "Duplicate token transaction.") from exc
    return wallet


def get_ledger_balance(db: Session, wallet_id: uuid.UUID) -> int:
    """Compute the authoritative total token balance from the append-only ledger."""
    total = db.scalar(
        select(func.coalesce(func.sum(TokenLedger.amount), 0)).where(
            TokenLedger.wallet_id == wallet_id
        )
    )
    return int(total or 0)


def get_wallet_summary(db: Session, user_id: uuid.UUID) -> Wallet:
    wallet = db.scalar(select(Wallet).where(Wallet.user_id == user_id))
    if wallet is None:
        raise AppError(404, "WALLET_NOT_FOUND", "Wallet not found.")
    return wallet
