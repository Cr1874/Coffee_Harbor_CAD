# this file is used to seed the database with the starting menu. It is safe to run multiple times, as it will only add products if there are none yet.
# It is ran from the backend folder:  python -m app.seed

from sqlalchemy import select

from app.database import SessionLocal
from app.models import Product

STARTING_MENU = [
    {"name": "Latte", "base_price_cents": 350},
    {"name": "Cappuccino", "base_price_cents": 380},
    {"name": "Americano", "base_price_cents": 300},
]

def seed_products(db):
    #Insert the starting menu only when there are no products yet.
    if db.scalars(select(Product)).first() is not None:
        return 0
    for item in STARTING_MENU:
        db.add(Product(**item, available=True))
    db.commit()
    return len(STARTING_MENU)


if __name__ == "__main__":
    with SessionLocal() as session:
        print(f"Added {seed_products(session)} products")