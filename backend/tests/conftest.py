import pytest

from app.core.config import get_settings
from app.database.session import Base, create_db_engine, create_session_factory


@pytest.fixture()
def db_session():
    """A clean database session for each test, using the TEST database."""
    engine = create_db_engine(get_settings().test_database_url)
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)

    session = create_session_factory(engine)()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(engine)
        engine.dispose()
