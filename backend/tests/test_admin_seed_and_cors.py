from app.core.security import verify_password
from app.models.user import User
from app.services.admin_service import ensure_admin
from tests.helpers import create_user


def test_ensure_admin_creates_an_admin_with_hashed_password(db_session):
    admin = ensure_admin(db_session, "Admin", "admin@example.com", "AdminPass123")

    assert admin.role == "admin"
    assert admin.hashed_password != "AdminPass123"
    assert verify_password("AdminPass123", admin.hashed_password)


def test_ensure_admin_twice_does_not_duplicate(db_session):
    ensure_admin(db_session, "Admin", "admin@example.com", "AdminPass123")
    ensure_admin(db_session, "Admin", "admin@example.com", "AdminPass123")

    assert db_session.query(User).filter_by(email="admin@example.com").count() == 1


def test_ensure_admin_promotes_an_existing_user(db_session):
    create_user(db_session, "boss@example.com", role="user")

    admin = ensure_admin(db_session, "Boss", "boss@example.com", "AdminPass123")

    assert admin.role == "admin"
    assert db_session.query(User).filter_by(email="boss@example.com").count() == 1


def test_cors_allows_the_frontend_origin(client):
    response = client.options(
        "/api/auth/login",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_cors_rejects_an_unknown_origin(client):
    response = client.options(
        "/api/auth/login",
        headers={
            "Origin": "http://evil.example.com",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert "access-control-allow-origin" not in response.headers
