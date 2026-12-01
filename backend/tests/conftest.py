import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.seed import seed_products

# Tests use their own database, so they never change real menu data.
test_engine = create_engine(os.environ["TEST_DATABASE_URL"])
TestSession = sessionmaker(bind=test_engine, autoflush=False)


@pytest.fixture
def db():
    """Create fresh tables with the starting menu, then remove them."""
    Base.metadata.create_all(test_engine)
    session = TestSession()
    seed_products(session)
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(test_engine)


@pytest.fixture
def client(db):
    """A test client whose requests use the test database."""
    app.dependency_overrides[get_db] = lambda: db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
