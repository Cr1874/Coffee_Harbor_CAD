from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Order as OrderRow
from app.routes.products import find_product, staff_only
from app.schemas import Order, OrderCreate, OrderRequest
from cafe_rules.rules import OrderRuleError, order_price_cents
from sqlalchemy import select

router = APIRouter(prefix="/api/orders", tags=["orders"])


def price_order(db: Session, order: OrderRequest) -> int:
    """Price one drink with the cafe_rules library."""
    product = find_product(db, order.product_id)
    if not product.available:
        raise HTTPException(status_code=400, detail="Drink is unavailable")
    try:
        return order_price_cents(
            product.base_price_cents,
            order.size,
            order.milk,
            order.extras,
            order.quantity,
        )
    except OrderRuleError as error:
        # A broken cafe rule becomes a 400 error with the reason.
        raise HTTPException(status_code=400, detail=str(error))


@router.post("/quote")
def quote_order(order: OrderRequest, db: Session = Depends(get_db)):
    """Return the price of one drink without saving it."""
    return {"total_cents": price_order(db, order)}


@router.post("", response_model=Order, status_code=201)
def place_order(new_order: OrderCreate, db: Session = Depends(get_db)):
    """Save an order and return it with its new id."""
    # Price every drink in the order and add them up.
    total = sum(price_order(db, item) for item in new_order.items)
    order = OrderRow(**new_order.model_dump(), total_cents=total)
    db.add(order)
    db.commit()
    db.refresh(order)  # get the values the database filled in
    return order


@router.get("", response_model=list[Order], dependencies=staff_only)
def list_orders(db: Session = Depends(get_db)):
    """Return all orders in the database."""
    return db.scalars(select(OrderRow)).all()


@router.delete("/{order_id}", status_code=204, dependencies=staff_only)
def delete_order(order_id: int, db: Session = Depends(get_db)):
    """Delete an order by id."""
    order = db.get(OrderRow, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    db.delete(order)
    db.commit()
