import os
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pwdlib import PasswordHash
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Staff

TOKEN_MINUTES = 60
ALGORITHM = "HS256"

# Argon2 is slow on purpose, which makes guessing passwords expensive.
password_hasher = PasswordHash.recommended()
bearer = HTTPBearer()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return password_hasher.verify(password, password_hash)


def clean_email(email: str) -> str:
    return email.strip().lower()


def find_staff(db: Session, email: str) -> Staff | None:
    return db.scalars(
        select(Staff).where(Staff.email == clean_email(email))
    ).first()


def create_access_token(email: str) -> str:
    """A signed token that proves who logged in, valid for an hour."""
    expires = datetime.now(timezone.utc) + timedelta(minutes=TOKEN_MINUTES)
    # "sub" is who the token belongs to, "exp" is when it stops working.
    return jwt.encode(
        {"sub": email, "exp": expires},
        os.environ["JWT_SECRET"],
        algorithm=ALGORITHM,
    )


def require_staff(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db),
) -> Staff:
    """Let the request through only with a valid, unexpired staff token."""
    not_allowed = HTTPException(
        status_code=401,
        detail="Staff login required",
        headers={"WWW-Authenticate": "Bearer"},
    )
    # jwt.decode checks the signature and the expiry time.
    try:
        claims = jwt.decode(
            credentials.credentials,
            os.environ["JWT_SECRET"],
            algorithms=[ALGORITHM],
        )
    except jwt.InvalidTokenError:  # bad signature, expired or malformed
        raise not_allowed
    staff = find_staff(db, claims["sub"])
    if staff is None:
        raise not_allowed
    return staff
