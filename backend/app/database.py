
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker


# Read the database URL from environment variables.
# Locally, use SQLite inside the backend folder.
# On Railway, use the persistent volume database URL.
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "sqlite:///./meena_ledger.db"
)


# SQLite requires check_same_thread=False.
# PostgreSQL and other databases do not need this setting.
connect_args = {}

if DATABASE_URL.startswith("sqlite"):
    connect_args = {
        "check_same_thread": False
    }


# Create database engine
engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args
)


# Create database session
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)


# Base class for SQLAlchemy models
Base = declarative_base()


# Database dependency for FastAPI routes
def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
