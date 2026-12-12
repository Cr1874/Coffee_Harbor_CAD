from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class Product(BaseModel):
    """What the API sends back for each product."""
    # Lets Pydantic read the values straight from a database row.
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(gt=0)
    name: str = Field(min_length=1)
    # Prices are whole cents (350 = EUR 3.50) and can never be negative.
    base_price_cents: int = Field(ge=0)
    available: bool


class ProductCreate(BaseModel):
    # What staff must send to add a new product.
    # extra="forbid": unknown fields are rejected, not ignored.
    model_config = ConfigDict(strict=True, extra="forbid")

    name: str = Field(min_length=1, max_length=100)
    base_price_cents: int = Field(ge=0)
    available: bool = True  # new products are available unless told


class LoginRequest(BaseModel):
    model_config = ConfigDict(strict=True, extra="forbid")

    email: str = Field(min_length=1, max_length=254)
    password: str = Field(min_length=1)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class OrderRequest(BaseModel):
    # One drink, as chosen by the customer.
    # The schema checks the types; cafe_rules checks the values.
    model_config = ConfigDict(strict=True, extra="forbid")

    product_id: int
    size: str
    milk: str
    extras: list[str] = []
    quantity: int


class OrderCreate(BaseModel):
    # What a customer sends to place an order: a name and their drinks.
    model_config = ConfigDict(strict=True, extra="forbid")

    customer_name: str = Field(min_length=1, max_length=100)
    items: list[OrderRequest] = Field(min_length=1)


class Order(OrderCreate):
    """What the API sends back for a saved order."""
    model_config = ConfigDict(from_attributes=True)

    id: int
    total_cents: int
    status: str
    created_at: datetime


class ProductUpdate(BaseModel):
    # What staff may send to change a product.
    model_config = ConfigDict(strict=True, extra="forbid")

    name: str | None = Field(default=None, min_length=1, max_length=100)
    base_price_cents: int | None = Field(default=None, ge=0)
    available: bool | None = None
