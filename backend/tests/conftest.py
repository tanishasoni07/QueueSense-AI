from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.db.base import Base
from app.db.session import get_db
from app.main import app


@pytest.fixture()
def client(tmp_path) -> Generator[TestClient, None, None]:
    engine = create_engine(f"sqlite:///{tmp_path / 'test.db'}", connect_args={"check_same_thread": False})
    testing_session = sessionmaker(bind=engine, autocommit=False, autoflush=False, expire_on_commit=False)
    Base.metadata.create_all(bind=engine)

    def override_get_db() -> Generator[Session, None, None]:
        db = testing_session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def seed_location(client):
    def seed() -> None:
        from app.models import Building, Floor, QrLocation

        db = next(app.dependency_overrides[get_db]())
        db.add(Building(id="b1", name="Test Building", short_name="Test", code="T1"))
        db.add(Floor(id="f1", building_id="b1", floor_number=1, name="Ground", capacity=10))
        db.add(QrLocation(id="loc1", floor_id="f1", qr_code="TEST-F1", label="Test QR"))
        db.commit()
        db.close()

    return seed
