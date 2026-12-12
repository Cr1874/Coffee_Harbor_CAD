import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.seed import seed_products, seed_staff

# Tests use their own database, so they never change real menu data.
test_engine = create_engine(os.environ["TEST_DATABASE_URL"])
TestSession = sessionmaker(bind=test_engine, autoflush=False)

# The key that signs login tokens during tests.
os.environ["JWT_SECRET"] = "test-secret-at-least-32-bytes-long"


@pytest.fixture
def db():
    """Fresh tables with the starting menu and one staff login."""
    # Code before yield sets up each test; code after it cleans up.
    Base.metadata.create_all(test_engine)
    session = TestSession()
    seed_products(session)
    seed_staff(session, "staff@harbour.ie", "correct-horse")
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(test_engine)


@pytest.fixture
def client(db):
    """A test client whose requests use the test database."""
    # Swap the real database for the test one while the test runs.
    app.dependency_overrides[get_db] = lambda: db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def staff_headers(client):
    """Log in as staff and return the header that proves it."""
    response = client.post(
        "/api/auth/login",
        json={"email": "staff@harbour.ie", "password": "correct-horse"},
    )
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
