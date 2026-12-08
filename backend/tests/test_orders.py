# Tests for POST /api/orders/quote, which uses the cafe_rules library.
# Every test starts with 3 products from seed.py:
# 1 Latte 350, 2 Cappuccino 380, 3 Americano 300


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


def test_quantity_7_gives_400(client):
    response = client.post("/api/orders/quote", json={
        "product_id": 1, "size": "large", "milk": "oat",
        "extras": [], "quantity": 7,
    })
    assert response.status_code == 400
    assert "quantity" in response.json()["detail"]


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
