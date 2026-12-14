import os
from typing import Generator
from urllib.parse import quote_plus

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from backend.app.config.settings import settings


def get_database_url(db_name: str | None = None) -> str:
    """Build a PostgreSQL SQLAlchemy URL from settings without hardcoding credentials."""
    target_db = db_name or os.environ.get("POSTCRAFT_DB_NAME") or settings.PGDATABASE
    user = quote_plus(settings.PGUSER)
    password = quote_plus(settings.PGPASSWORD)
    host = settings.PGHOST
    port = settings.PGPORT
    return f"postgresql+psycopg2://{user}:{password}@{host}:{port}/{target_db}"


engine = create_engine(
    get_database_url(),
    pool_pre_ping=True,
    future=True,
)

SessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
    class_=Session,
)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency that yields a SQLAlchemy 2.0 Session and closes it safely."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
