from app.models import Product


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