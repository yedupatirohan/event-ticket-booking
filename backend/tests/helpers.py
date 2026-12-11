from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.core.security import create_access_token, hash_password
from app.models.event import Event
from app.models.user import User


def create_user(db, email="user@example.com", role="user"):
    user = User(
        name="Tester",
        email=email,
        hashed_password=hash_password("Secret123"),
        role=role,
    )
    db.add(user)
    db.commit()
    return user


def auth_header(user):
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


def create_event(
    db,
    code="EVT-1",
    days_from_now=7,
    seats=100,
    price="500.00",
    name="Rock Night",
    venue="City Arena",
    category="concert",
):
    """Insert an event directly into the database (negative days = past event)."""
    event = Event(
        event_code=code,
        name=name,
        venue=venue,
        category=category,
        starts_at=datetime.now(timezone.utc) + timedelta(days=days_from_now),
        price=Decimal(price),
        total_seats=seats,
        available_seats=seats,
    )
    db.add(event)
    db.commit()
    return event
