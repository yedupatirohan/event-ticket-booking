from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from app.core.config import get_settings


class InvalidTokenError(Exception):
    """Raised when a token is expired, tampered with, or malformed."""


def hash_password(plain_password: str) -> str:
    """Return a salted bcrypt hash of the password."""
    # gensalt() creates a fresh random salt each time, so the same password
    # never produces the same hash twice.
    hashed = bcrypt.hashpw(plain_password.encode("utf-8"), bcrypt.gensalt())
    return hashed.decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Check a plain password against a stored bcrypt hash."""
    return bcrypt.checkpw(
        plain_password.encode("utf-8"), hashed_password.encode("utf-8")
    )


def create_access_token(user_id: int, expires_delta: timedelta | None = None) -> str:
    """Create a signed JWT whose 'sub' (subject) is the user id."""
    settings = get_settings()
    if expires_delta is None:
        expires_delta = timedelta(minutes=settings.access_token_expire_minutes)
    expire = datetime.now(timezone.utc) + expires_delta
    payload = {"sub": str(user_id), "exp": expire}
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict:
    """Verify the token's signature and expiry, and return its payload."""
    settings = get_settings()
    try:
        return jwt.decode(
            token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm]
        )
    except jwt.PyJWTError as error:
        # Hide library details: callers only need to know the token is bad.
        raise InvalidTokenError("Invalid or expired token") from error
