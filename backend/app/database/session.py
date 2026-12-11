from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker


class Base(DeclarativeBase):
    """Parent class for all SQLAlchemy table models."""


def create_db_engine(database_url: str) -> Engine:
    """Create an engine (connection pool) for the given database URL."""
    # pool_pre_ping checks a connection is alive before using it,
    # which avoids errors after the database restarts.
    return create_engine(database_url, pool_pre_ping=True)


def create_session_factory(engine: Engine) -> sessionmaker[Session]:
    """Create a factory that produces database sessions bound to the engine."""
    # autoflush=False and expire_on_commit=False keep behaviour predictable:
    # we decide when data is written, and objects stay readable after commit.
    return sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
