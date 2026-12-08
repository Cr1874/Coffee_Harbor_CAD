from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.routes.products import find_product
from app.schemas import OrderRequest
from cafe_rules.rules import OrderRuleError, order_price_cents

router = APIRouter(prefix="/api/orders", tags=["orders"])


@router.post("/quote")
def quote_order(order: OrderRequest, db: Session = Depends(get_db)):
    """Price a drink order with the cafe_rules library."""
    product = find_product(db, order.product_id)
    try:
        total = order_price_cents(
            product.base_price_cents,
            order.size,
            order.milk,
            order.extras,
            order.quantity,
        )
    except OrderRuleError as error:
        # A broken cafe rule becomes a 400 error with the reason.
        raise HTTPException(status_code=400, detail=str(error))
    return {"total_cents": total}
