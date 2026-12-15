import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# Reads backend/.env on local machine. On the cloud server the variables are
# set by the system instead, and this line simply finds nothing to load.
load_dotenv()

DATABASE_URL = os.environ["DATABASE_URL"]

# The engine manages connections to PostgreSQL. It only connects when used.
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine, autoflush=False)


class Base(DeclarativeBase):
    """Parent class for every database table."""


def get_db():
    """Give each request its own database session and always close it."""
    db = SessionLocal()
    # yield gives the session to the route. The finally part runs after
    # the request is finished, even if it failed.
    try:
        yield db
    finally:
        db.close()
