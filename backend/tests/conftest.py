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


@pytest.fixture()
def client(db_session):
    """A test client whose app uses the TEST database session."""
    # Imported here so tests that don't need the API still run.
    from fastapi.testclient import TestClient

    from app.dependencies.database import get_db
    from app.main import app

    def override_get_db():
        yield db_session

    # Replace the real database dependency with the test one.
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def admin_headers(db_session):
    from tests.helpers import auth_header, create_user

    return auth_header(create_user(db_session, "admin@example.com", role="admin"))


@pytest.fixture()
def user_headers(db_session):
    from tests.helpers import auth_header, create_user

    return auth_header(create_user(db_session, "user@example.com"))
