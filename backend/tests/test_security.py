from datetime import timedelta

import pytest

from app.core.security import (
    InvalidTokenError,
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_hash_is_not_the_plain_password():
    hashed = hash_password("Secret123")
    assert hashed != "Secret123"


def test_correct_password_verifies_and_wrong_one_does_not():
    hashed = hash_password("Secret123")
    assert verify_password("Secret123", hashed) is True
    assert verify_password("WrongPass", hashed) is False


def test_same_password_hashes_differently_each_time():
    assert hash_password("Secret123") != hash_password("Secret123")


def test_token_round_trip_returns_the_user_id():
    token = create_access_token(user_id=42)
    payload = decode_access_token(token)
    assert payload["sub"] == "42"


def test_expired_token_is_rejected():
    token = create_access_token(user_id=1, expires_delta=timedelta(seconds=-1))
    with pytest.raises(InvalidTokenError):
        decode_access_token(token)


def test_tampered_token_is_rejected():
    token = create_access_token(user_id=1)
    with pytest.raises(InvalidTokenError):
        decode_access_token(token + "x")
