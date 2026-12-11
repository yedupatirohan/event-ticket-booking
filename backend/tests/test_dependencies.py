from datetime import timedelta

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.core.security import create_access_token, hash_password
from app.dependencies.auth import get_current_user, require_admin
from app.dependencies.database import get_db
from app.models.user import User


def create_user(db, email, role="user"):
    user = User(
        name="Tester",
        email=email,
        hashed_password=hash_password("Secret123"),
        role=role,
    )
    db.add(user)
    db.commit()
    return user


def auth_header(user_id, **token_options):
    token = create_access_token(user_id, **token_options)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def guarded_client(db_session):
    """A tiny app with one login-only route and one admin-only route."""
    app = FastAPI()

    @app.get("/whoami")
    def whoami(user: User = Depends(get_current_user)):
        return {"id": user.id, "role": user.role}

    @app.get("/admin-only")
    def admin_only(user: User = Depends(require_admin)):
        return {"ok": True}

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client


def test_missing_token_returns_401(guarded_client):
    assert guarded_client.get("/whoami").status_code == 401


def test_garbage_token_returns_401(guarded_client):
    headers = {"Authorization": "Bearer not-a-real-token"}
    assert guarded_client.get("/whoami", headers=headers).status_code == 401


def test_expired_token_returns_401(guarded_client, db_session):
    user = create_user(db_session, "a@example.com")
    headers = auth_header(user.id, expires_delta=timedelta(seconds=-1))
    assert guarded_client.get("/whoami", headers=headers).status_code == 401


def test_valid_token_returns_the_user(guarded_client, db_session):
    user = create_user(db_session, "a@example.com")
    response = guarded_client.get("/whoami", headers=auth_header(user.id))

    assert response.status_code == 200
    assert response.json() == {"id": user.id, "role": "user"}


def test_token_for_deleted_user_returns_401(guarded_client):
    headers = auth_header(999999)  # no such user
    assert guarded_client.get("/whoami", headers=headers).status_code == 401


def test_admin_route_rejects_normal_user_with_403(guarded_client, db_session):
    user = create_user(db_session, "user@example.com", role="user")
    response = guarded_client.get("/admin-only", headers=auth_header(user.id))
    assert response.status_code == 403


def test_admin_route_allows_admin(guarded_client, db_session):
    admin = create_user(db_session, "admin@example.com", role="admin")
    response = guarded_client.get("/admin-only", headers=auth_header(admin.id))
    assert response.status_code == 200


def test_admin_route_without_token_returns_401(guarded_client):
    assert guarded_client.get("/admin-only").status_code == 401
