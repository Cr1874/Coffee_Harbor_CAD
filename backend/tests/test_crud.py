# Tests for the product CRUD endpoints.
# Changing products needs a staff login, so those tests use staff_headers.
# Every test starts with 3 products from seed.py:
#   1 Latte 350, 2 Cappuccino 380, 3 Americano 300

from app.models import Product

# READ


def test_read_product(client):
    response = client.get("/api/products/1")
    assert response.status_code == 200
    assert response.json()["name"] == "Latte"


def test_read_product_not_found(client):
    response = client.get("/api/products/999")
    assert response.status_code == 404


# CREATE

def test_create_product(client, staff_headers):
    response = client.post(
        "/api/products",
        json={"name": "Flat White", "base_price_cents": 370},
        headers=staff_headers,
    )
    assert response.status_code == 201
    assert response.json()["name"] == "Flat White"


# UPDATE

def test_update_product_price(client, staff_headers):
    response = client.patch(
        "/api/products/2",
        json={"base_price_cents": 360},
        headers=staff_headers,
    )
    assert response.status_code == 200
    assert response.json()["base_price_cents"] == 360


def test_update_product_availability(client, staff_headers):
    response = client.patch(
        "/api/products/3", json={"available": False}, headers=staff_headers
    )
    assert response.status_code == 200
    assert response.json()["available"] is False


# DELETE

def test_delete_product(client, staff_headers):
    response = client.delete("/api/products/1", headers=staff_headers)
    assert response.status_code == 204
    # After deleting, the product can no longer be found
    assert client.get("/api/products/1").status_code == 404


def test_deleted_product_is_archived(client, db, staff_headers):
    client.delete("/api/products/1", headers=staff_headers)
    # The row is kept in the database, just marked as archived
    assert db.get(Product, 1).archived is True


def test_delete_product_not_found(client, staff_headers):
    response = client.delete("/api/products/999", headers=staff_headers)
    assert response.status_code == 404


# VALIDATION: bad data gets a 422 error

def test_create_product_empty_name(client, staff_headers):
    response = client.post(
        "/api/products",
        json={"name": "", "base_price_cents": 300},
        headers=staff_headers,
    )
    assert response.status_code == 422


def test_create_product_negative_price(client, staff_headers):
    response = client.post(
        "/api/products",
        json={"name": "Mocha", "base_price_cents": -1},
        headers=staff_headers,
    )
    assert response.status_code == 422


def test_create_product_price_in_euros(client, staff_headers):
    response = client.post(
        "/api/products",
        json={"name": "Mocha", "base_price_cents": 3.5},
        headers=staff_headers,
    )
    assert response.status_code == 422


def test_create_product_unknown_field(client, staff_headers):
    response = client.post(
        "/api/products",
        json={"name": "Mocha", "base_price_cents": 300, "colour": "brown"},
        headers=staff_headers,
    )
    assert response.status_code == 422


def test_update_product_negative_price(client, staff_headers):
    response = client.patch(
        "/api/products/1",
        json={"base_price_cents": -50},
        headers=staff_headers,
    )
    assert response.status_code == 422
