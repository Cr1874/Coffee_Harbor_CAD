from datetime import datetime

from sqlalchemy import (
    JSON, Boolean, CheckConstraint, DateTime, ForeignKey, Integer, String, func
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Product(Base):
    """A drink on the menu, stored in the products table."""

    __tablename__ = "products"
    # Database-level safety net: a price can never be negative.
    __table_args__ = (
        CheckConstraint("base_price_cents >= 0", name="price_not_negative"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    base_price_cents: Mapped[int] = mapped_column(Integer)
    available: Mapped[bool] = mapped_column(Boolean, default=True)
    # Archived products are hidden from the menu instead of being deleted.
    archived: Mapped[bool] = mapped_column(Boolean, default=False)


class Staff(Base):
    """A staff member who can sign in and change the menu."""

    __tablename__ = "staff"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True)
    # Only a hash is stored, never the password itself.
    password_hash: Mapped[str] = mapped_column(String(255))


class Order(Base):
    """A customer's drink order, waiting to be collected."""

    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    customer_name: Mapped[str] = mapped_column(String(100))
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"))
    size: Mapped[str] = mapped_column(String(20))
    milk: Mapped[str] = mapped_column(String(20))
    extras: Mapped[list[str]] = mapped_column(JSON)
    quantity: Mapped[int] = mapped_column(Integer)
    # The price when ordered, so later menu changes don't alter old orders.
    total_cents: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(20), default="received")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
