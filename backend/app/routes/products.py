from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Product as ProductRow
from app.schemas import Product, ProductCreate, ProductUpdate
from app.security import require_staff

router = APIRouter(prefix="/api/products", tags=["products"])
# Reading the menu is public; every change needs a staff login.
staff_only = [Depends(require_staff)]


def find_product(db: Session, product_id: int) -> ProductRow:
    """Get a product that is not archived, or send back a 404 error."""
    product = db.get(ProductRow, product_id)
    if product is None or product.archived:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


# READ all: the customer menu
@router.get("", response_model=list[Product])
def list_products(db: Session = Depends(get_db)):
    """Return every product that is not archived, ordered by id."""
    query = (
        select(ProductRow)
        .where(ProductRow.archived.is_(False))
        .order_by(ProductRow.id)
    )
    return db.scalars(query).all()


# READ one
@router.get("/{product_id}", response_model=Product)
def get_product(product_id: int, db: Session = Depends(get_db)):
    """Return one product."""
    return find_product(db, product_id)


# CREATE
@router.post("", response_model=Product, status_code=201,
             dependencies=staff_only)
def create_product(new_product: ProductCreate,
                   db: Session = Depends(get_db)):
    """Add a new product and return it with its new id."""
    # fills in the row's fields from the product that was sent.
    product = ProductRow(**new_product.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)  # get the id the database gave it
    return product


# UPDATE
@router.patch("/{product_id}", response_model=Product,
              dependencies=staff_only)
def update_product(product_id: int, changes: ProductUpdate,
                   db: Session = Depends(get_db)):
    """Change only the fields that were sent."""
    product = find_product(db, product_id)

    # exclude_unset: skip fields that were not sent at all
    # exclude_none:  skip fields sent as null
    sent_fields = changes.model_dump(exclude_unset=True, exclude_none=True)
    for field_name, new_value in sent_fields.items():
        setattr(product, field_name, new_value)

    db.commit()
    db.refresh(product)
    return product


# DELETE (archive)
@router.delete("/{product_id}", status_code=204,
               dependencies=staff_only)
def archive_product(product_id: int, db: Session = Depends(get_db)):
    """Hide a product from the menu but keep it for order history."""
    product = find_product(db, product_id)
    product.archived = True
    db.commit()
