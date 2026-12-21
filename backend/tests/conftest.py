from collections.abc import Generator
import os
from pathlib import Path
import uuid

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.db import Base, get_db
from app.deps import get_emailer
from app.main import app
from app.models.settings import Setting
from app.rate_limit import limiter
from app.services.emailer import InMemoryEmailer
from app.services.profile import clear_obligation_checkers


def _seed_default_settings(db: Session) -> None:
    defaults = {
        "bid_window_hours": "72",
        "return_window_hours": "48",
        "auto_confirm_days": "3",
        "max_starting_bid": "200",
    }
    for key, value in defaults.items():
        db.add(Setting(id=uuid.uuid4(), key=key, value=value))
    db.commit()


@pytest.fixture()
def db_session(tmp_path: Path) -> Generator[Session, None, None]:
    test_db_url = os.environ.get("TEST_DATABASE_URL")
    if test_db_url:
        engine = create_engine(test_db_url, pool_pre_ping=True)
    else:
        db_file = tmp_path / "test_unworn.db"
        engine = create_engine(
            f"sqlite:///{db_file}",
            connect_args={"check_same_thread": False},
        )

    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(
        bind=engine, autoflush=False, autocommit=False, expire_on_commit=False
    )
    session = TestingSessionLocal()
    _seed_default_settings(session)
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture()
def emailer() -> InMemoryEmailer:
    return InMemoryEmailer()


@pytest.fixture()
def client(db_session: Session, emailer: InMemoryEmailer) -> Generator[TestClient, None, None]:
    def _override_db() -> Generator[Session, None, None]:
        yield db_session

    def _override_emailer() -> InMemoryEmailer:
        return emailer

    app.dependency_overrides[get_db] = _override_db
    app.dependency_overrides[get_emailer] = _override_emailer
    limiter.reset()
    clear_obligation_checkers()

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    clear_obligation_checkers()
