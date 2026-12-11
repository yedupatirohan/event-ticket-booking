from app.models.user import User

REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"

VALID_USER = {"name": "Asha", "email": "asha@example.com", "password": "Secret123"}


def test_register_returns_201_without_password(client):
    response = client.post(REGISTER_URL, json=VALID_USER)

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "asha@example.com"
    assert body["role"] == "user"
    assert "password" not in body
    assert "hashed_password" not in body


def test_register_stores_a_hashed_password(client, db_session):
    client.post(REGISTER_URL, json=VALID_USER)

    user = db_session.query(User).filter_by(email="asha@example.com").one()
    assert user.hashed_password != "Secret123"
    assert user.hashed_password.startswith("$2")  # bcrypt hashes start with $2


def test_register_duplicate_email_returns_409(client):
    client.post(REGISTER_URL, json=VALID_USER)
    response = client.post(REGISTER_URL, json=VALID_USER)

    assert response.status_code == 409


def test_register_invalid_email_returns_422(client):
    response = client.post(REGISTER_URL, json={**VALID_USER, "email": "not-an-email"})
    assert response.status_code == 422


def test_register_short_password_returns_422(client):
    response = client.post(REGISTER_URL, json={**VALID_USER, "password": "short"})
    assert response.status_code == 422


def test_register_cannot_create_an_admin(client):
    response = client.post(REGISTER_URL, json={**VALID_USER, "role": "admin"})

    assert response.status_code == 201
    assert response.json()["role"] == "user"


def test_login_returns_access_token(client):
    client.post(REGISTER_URL, json=VALID_USER)

    response = client.post(
        LOGIN_URL, json={"email": "asha@example.com", "password": "Secret123"}
    )

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]


def test_login_wrong_password_returns_401(client):
    client.post(REGISTER_URL, json=VALID_USER)

    response = client.post(
        LOGIN_URL, json={"email": "asha@example.com", "password": "WrongPass1"}
    )
    assert response.status_code == 401


def test_login_unknown_email_returns_401(client):
    response = client.post(
        LOGIN_URL, json={"email": "nobody@example.com", "password": "Secret123"}
    )
    assert response.status_code == 401
