from tests.helpers import auth_header, create_user

ME_URL = "/api/auth/me"


def test_me_requires_login(client):
    assert client.get(ME_URL).status_code == 401


def test_me_returns_the_current_user_without_secrets(client, db_session):
    admin = create_user(db_session, "boss@example.com", role="admin")

    response = client.get(ME_URL, headers=auth_header(admin))

    assert response.status_code == 200
    body = response.json()
    assert body["email"] == "boss@example.com"
    assert body["role"] == "admin"
    assert "hashed_password" not in body
    assert "password" not in body
