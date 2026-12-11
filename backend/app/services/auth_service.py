from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User


class EmailAlreadyRegisteredError(Exception):
    pass


class InvalidCredentialsError(Exception):
    pass


def register_user(db: Session, name: str, email: str, password: str) -> User:
    """Create a normal user. The role is always 'user'."""
    email = email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise EmailAlreadyRegisteredError(email)
    user = User(name=name, email=email, hashed_password=hash_password(password))
    db.add(user)
    db.commit()
    return user


def login_user(db: Session, email: str, password: str) -> str:
    """Return an access token, or raise InvalidCredentialsError."""
    user = db.scalar(select(User).where(User.email == email.lower()))
    # Same error for "no such user" and "wrong password" on purpose.
    if user is None or not verify_password(password, user.hashed_password):
        raise InvalidCredentialsError()
    return create_access_token(user_id=user.id)
