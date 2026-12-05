from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import LoginRequest, Token
from app.security import create_access_token, find_staff, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=Token)
def login(details: LoginRequest, db: Session = Depends(get_db)):
    """Swap a staff email and password for an access token."""
    staff = find_staff(db, details.email)
    # One message for both cases, so the API never reveals who is staff.
    if staff is None or not verify_password(
        details.password, staff.password_hash
    ):
        raise HTTPException(
            status_code=401, detail="Incorrect email or password"
        )
    return Token(access_token=create_access_token(staff.email))
