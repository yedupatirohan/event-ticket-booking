from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlalchemy.exc import IntegrityError

from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User


def make_user(email="a@example.com"):
    return User(name="Asha", email=email, hashed_password="hashed")


def make_event(code="EVT-1"):
    return Event(
        event_code=code,
        name="Rock Night",
        venue="Arena",
        category="concert",
        starts_at=datetime.now(timezone.utc) + timedelta(days=7),
        price=Decimal("500.00"),
        total_seats=100,
        available_seats=100,
    )


def test_user_defaults_to_user_role(db_session):
    user = make_user()
    db_session.add(user)
    db_session.commit()
    assert user.id is not None
    assert user.role == "user"


def test_duplicate_user_email_is_rejected(db_session):
    db_session.add(make_user("same@example.com"))
    db_session.commit()
    db_session.add(make_user("same@example.com"))
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_duplicate_event_code_is_rejected(db_session):
    db_session.add(make_event("DUP"))
    db_session.commit()
    db_session.add(make_event("DUP"))
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_available_seats_cannot_go_negative(db_session):
    event = make_event()
    event.available_seats = -1
    db_session.add(event)
    with pytest.raises(IntegrityError):
        db_session.commit()


def test_booking_stores_price_snapshot_and_defaults(db_session):
    user, event = make_user(), make_event()
    db_session.add_all([user, event])
    db_session.commit()

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        ticket_quantity=2,
        price_per_ticket_at_booking=Decimal("500.00"),
        total_amount=Decimal("1000.00"),
    )
    db_session.add(booking)
    db_session.commit()

    event.price = Decimal("900.00")  # price changes later
    db_session.commit()

    assert booking.status == "confirmed"
    assert booking.booking_timestamp is not None
    assert booking.price_per_ticket_at_booking == Decimal("500.00")
