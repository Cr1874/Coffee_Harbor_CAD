# Tests for pricing an order (POST /api/orders/quote) and placing one
# (POST /api/orders). Both use the cafe_rules library.
# Every test starts with 3 products from seed.py:
# 1 Latte 350, 2 Cappuccino 380, 3 Americano 300

from app.models import Order, Product


# Pricing an order

def test_two_large_oat_lattes_cost_880(client):
    response = client.post("/api/orders/quote", json={
        "product_id": 1, "size": "large", "milk": "oat",
        "extras": [], "quantity": 2,
    })
    assert response.status_code == 200
    assert response.json() == {"total_cents": 880}


def test_unknown_milk_gives_400(client):
    response = client.post("/api/orders/quote", json={
        "product_id": 1, "size": "large", "milk": "goat",
        "extras": [], "quantity": 1,
    })
    assert response.status_code == 400
    assert "milk" in response.json()["detail"]


def test_unknown_product_gives_404(client):
    response = client.post("/api/orders/quote", json={
        "product_id": 999, "size": "large", "milk": "oat",
        "extras": [], "quantity": 1,
    })
    assert response.status_code == 404
    assert response.json()["detail"] == "Product not found"


def test_quantity_as_text_gives_422(client):
    response = client.post("/api/orders/quote", json={
        "product_id": 1, "size": "large", "milk": "oat",
        "extras": [], "quantity": "two",
    })
    assert response.status_code == 422


# Place an order

LATTES = {
    "product_id": 1, "size": "large", "milk": "oat",
    "extras": [], "quantity": 2,
}
CAPPUCCINO = {
    "product_id": 2, "size": "small", "milk": "whole",
    "extras": [], "quantity": 1,
}
GOAT_MILK_LATTE = {
    "product_id": 1, "size": "small", "milk": "goat",
    "extras": [], "quantity": 1,
}


def test_one_order_can_have_many_drinks(client, db):
    response = client.post("/api/orders", json={
        "customer_name": "Aoife", "items": [LATTES, CAPPUCCINO],
    })
    assert response.status_code == 201
    # 880 for the lattes + 380 for the cappuccino
    assert response.json()["total_cents"] == 1260
    assert response.json()["status"] == "received"
    assert db.query(Order).count() == 1


def test_order_with_one_bad_drink_is_not_saved(client, db):
    response = client.post("/api/orders", json={
        "customer_name": "Aoife", "items": [LATTES, GOAT_MILK_LATTE],
    })
    assert response.status_code == 400
    assert db.query(Order).count() == 0


def test_unavailable_drink_cannot_be_ordered(client, db):
    # Mark the Latte unavailable straight in the database.
    db.get(Product, 1).available = False
    db.commit()

    response = client.post("/api/orders", json={
        "customer_name": "Aoife", "items": [LATTES],
    })
    assert response.status_code == 400
    assert db.query(Order).count() == 0


def test_empty_order_gives_422(client):
    response = client.post("/api/orders", json={
        "customer_name": "Aoife", "items": [],
    })
    assert response.status_code == 422


# Staff managing orders

def test_staff_can_see_orders(client, staff_headers):
    client.post("/api/orders", json={
        "customer_name": "Aoife", "items": [LATTES],
    })
    response = client.get("/api/orders", headers=staff_headers)
    assert response.status_code == 200
    assert response.json()[0]["customer_name"] == "Aoife"


def test_viewing_orders_needs_login(client):
    response = client.get("/api/orders")
    assert response.status_code == 401
