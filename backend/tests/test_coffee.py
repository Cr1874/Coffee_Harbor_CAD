from app.models import Product


def test_menu_returns_product_information(client):
    response = client.get("/api/products")

    assert response.status_code == 200
    products = response.json()
    assert isinstance(products, list)
    assert products
    # This is a set of the expected fields that the Angular frontend
    # expects to receive for each product.
    expected_fields = {"id", "name", "base_price_cents", "available"}

    for product in products:
        assert expected_fields <= product.keys()
        assert isinstance(product["name"], str)


def test_menu_prices_are_nonnegative_integer_cents(client):
    response = client.get("/api/products")

    assert response.status_code == 200
    for product in response.json():
        assert type(product["base_price_cents"]) is int
        # Exact type check also rejects float values that are mathematically
        # integers, like 350.0, which is important because the frontend
        # expects an integer value for price in cents.
        assert product["base_price_cents"] >= 0


def test_health_endpoint_still_works(client):
    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_menu_shows_products_saved_in_database(client, db):
    # Save a new drink straight into the test database.
    db.add(Product(name="Flat White", base_price_cents=370))
    db.commit()

    response = client.get("/api/products")

    names = [product["name"] for product in response.json()]
    assert "Flat White" in names


def test_menu_hides_archived_products(client, db):
    db.add(Product(name="Autumn Mocha", base_price_cents=400, archived=True))
    db.commit()

    response = client.get("/api/products")

    names = [product["name"] for product in response.json()]
    assert "Autumn Mocha" not in names
