# This file seeds the database with the starting menu. It is safe to run
# multiple times, as it only adds products if there are none yet.
# It is ran from the backend folder:  python -m app.seed
# Set STAFF_EMAIL and STAFF_PASSWORD to also create a staff login.

import os

from sqlalchemy import select

from app.database import SessionLocal
from app.models import Product, Staff
from app.security import clean_email, find_staff, hash_password

STARTING_MENU = [
    {"name": "Latte", "base_price_cents": 350},
    {"name": "Cappuccino", "base_price_cents": 380},
    {"name": "Americano", "base_price_cents": 300},
]


def seed_products(db):
    # Insert the starting menu only when there are no products yet.
    if db.scalars(select(Product)).first() is not None:
        return 0
    for item in STARTING_MENU:
        db.add(Product(**item, available=True))
    db.commit()
    return len(STARTING_MENU)


def seed_staff(db, email, password):
    """Create a staff login unless that email already has one."""
    if find_staff(db, email) is not None:
        return False
    db.add(Staff(
        email=clean_email(email), password_hash=hash_password(password)
    ))
    db.commit()
    return True


if __name__ == "__main__":
    with SessionLocal() as session:
        print(f"Added {seed_products(session)} products")
        email = os.environ.get("STAFF_EMAIL")
        password = os.environ.get("STAFF_PASSWORD")
        if email and password:
            created = seed_staff(session, email, password)
            print(f"Staff login {email}: {'created' if created else 'exists'}")
