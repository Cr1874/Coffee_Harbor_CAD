# Tests for staff login.
# Every test starts with one staff login from conftest.py:
#   staff@harbour.ie / correct-horse

from app import security
from app.models import Staff

# LOGIN


def test_login_with_correct_password(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "staff@harbour.ie", "password": "correct-horse"},
    )
    assert response.status_code == 200
    assert "access_token" in response.json()


def test_login_with_wrong_password(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "staff@harbour.ie", "password": "wrong-horse"},
    )
    assert response.status_code == 401


def test_login_with_unknown_email(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "nobody@harbour.ie", "password": "correct-horse"},
    )
    assert response.status_code == 401


def test_login_ignores_capital_letters_in_email(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "Staff@Harbour.ie", "password": "correct-horse"},
    )
    assert response.status_code == 200


def test_password_is_not_saved_as_plain_text(db):
    # Read the staff row straight from the database.
    staff = db.get(Staff, 1)
    assert staff.password_hash != "correct-horse"


# PROTECTED ROUTES: changing the menu needs a login

def test_menu_is_public(client):
    response = client.get("/api/products")
    assert response.status_code == 200


def test_adding_a_product_needs_login(client):
    response = client.post(
        "/api/products", json={"name": "Mocha", "base_price_cents": 400}
    )
    assert response.status_code == 401


def test_changing_a_product_needs_login(client):
    response = client.patch("/api/products/1", json={"available": False})
    assert response.status_code == 401


def test_archiving_a_product_needs_login(client):
    response = client.delete("/api/products/1")
    assert response.status_code == 401


def test_made_up_token_is_rejected(client):
    headers = {"Authorization": "Bearer not-a-real-token"}
    response = client.delete("/api/products/1", headers=headers)
    assert response.status_code == 401


def test_expired_token_is_rejected(client, monkeypatch):
    # Pretend tokens last -1 minutes, so the new token is already expired.
    # monkeypatch changes the value for this test only.
    monkeypatch.setattr(security, "TOKEN_MINUTES", -1)
    response = client.post(
        "/api/auth/login",
        json={"email": "staff@harbour.ie", "password": "correct-horse"},
    )
    headers = {"Authorization": f"Bearer {response.json()['access_token']}"}

    response = client.delete("/api/products/1", headers=headers)
    assert response.status_code == 401
