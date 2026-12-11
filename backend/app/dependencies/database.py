from collections.abc import Iterator

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.session import create_db_engine, create_session_factory

_engine = None
_session_factory = None


def get_db() -> Iterator[Session]:
    """Give each request its own session, and always close it afterwards."""
    global _engine, _session_factory
    if _session_factory is None:
        _engine = create_db_engine(get_settings().database_url)
        _session_factory = create_session_factory(_engine)
    session = _session_factory()
    try:
        yield session
    finally:
        session.close()
