from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Product as ProductRow
from app.schemas import Product

router = APIRouter(prefix="/api/products", tags=["products"])


@router.get("", response_model=list[Product])
def list_products(db: Session = Depends(get_db)):
    """Return the products saved in the database, ordered by id."""
    query = select(ProductRow).order_by(ProductRow.id) # ProductRow is the database table, Product is the schema used for the API response
    return db.scalars(query).all()