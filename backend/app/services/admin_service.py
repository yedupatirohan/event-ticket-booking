from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.user import User


def ensure_admin(db: Session, name: str, email: str, password: str) -> User:
    """Create an admin, or promote the existing user with this email."""
    email = email.lower()
    user = db.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(
            name=name,
            email=email,
            hashed_password=hash_password(password),
            role="admin",
        )
        db.add(user)
    else:
        user.role = "admin"
    db.commit()
    return user
