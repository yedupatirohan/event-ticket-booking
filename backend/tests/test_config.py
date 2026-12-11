import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_settings_are_read_from_environment(monkeypatch):
    # monkeypatch sets env vars only for this test, then undoes them.
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg2://u:p@localhost:5432/db")
    monkeypatch.setenv("TEST_DATABASE_URL", "postgresql+psycopg2://u:p@localhost:5432/db_test")
    monkeypatch.setenv("JWT_SECRET_KEY", "test-secret")
    monkeypatch.setenv("JWT_ALGORITHM", "HS256")
    monkeypatch.setenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")

    # _env_file=None stops it reading your real .env during the test.
    settings = Settings(_env_file=None)

    assert settings.database_url == "postgresql+psycopg2://u:p@localhost:5432/db"
    assert settings.test_database_url == "postgresql+psycopg2://u:p@localhost:5432/db_test"
    assert settings.jwt_secret_key == "test-secret"
    assert settings.jwt_algorithm == "HS256"
    assert settings.access_token_expire_minutes == 30


def test_settings_require_a_jwt_secret(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql+psycopg2://u:p@localhost:5432/db")
    monkeypatch.setenv("TEST_DATABASE_URL", "postgresql+psycopg2://u:p@localhost:5432/db_test")
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)

    with pytest.raises(ValidationError):
        Settings(_env_file=None)
