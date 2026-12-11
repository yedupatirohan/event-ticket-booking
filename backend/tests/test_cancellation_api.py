from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.models.booking import Booking
from tests.helpers import auth_header, create_event, create_user


def book_url(event_id):
    return f"/api/events/{event_id}/book"


def cancel_url(booking_id):
    return f"/api/bookings/{booking_id}/cancel"


def make_booking(client, headers, event_id, tickets=3):
    response = client.post(book_url(event_id), json={"tickets": tickets}, headers=headers)
    assert response.status_code == 201
    return response.json()["id"]


def test_cancel_requires_login(client):
    assert client.post(cancel_url(1)).status_code == 401


def test_owner_can_cancel_and_seats_are_restored(client, db_session, user_headers):
    event = create_event(db_session, seats=10)
    booking_id = make_booking(client, user_headers, event.id, tickets=3)
    db_session.refresh(event)
    assert event.available_seats == 7

    response = client.post(cancel_url(booking_id), headers=user_headers)

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"
    db_session.refresh(event)
    assert event.available_seats == 10


def test_cancelled_booking_keeps_its_price_snapshot(client, db_session, user_headers):
    event = create_event(db_session, price="500.00")
    booking_id = make_booking(client, user_headers, event.id, tickets=2)

    client.post(cancel_url(booking_id), headers=user_headers)

    booking = db_session.get(Booking, booking_id)
    db_session.refresh(booking)
    assert booking.status == "cancelled"
    assert booking.total_amount == Decimal("1000.00")


def test_cannot_cancel_another_users_booking(client, db_session, user_headers):
    event = create_event(db_session, seats=10)
    booking_id = make_booking(client, user_headers, event.id, tickets=3)
    stranger = create_user(db_session, "stranger@example.com")

    response = client.post(cancel_url(booking_id), headers=auth_header(stranger))

    assert response.status_code == 404
    assert response.json()["detail"] == "Booking not found"
    db_session.refresh(event)
    assert event.available_seats == 7
    assert db_session.get(Booking, booking_id).status == "confirmed"


def test_cancelling_twice_returns_409_and_restores_seats_only_once(
    client, db_session, user_headers
):
    event = create_event(db_session, seats=10)
    booking_id = make_booking(client, user_headers, event.id, tickets=3)

    first = client.post(cancel_url(booking_id), headers=user_headers)
    second = client.post(cancel_url(booking_id), headers=user_headers)

    assert first.status_code == 200
    assert second.status_code == 409
    db_session.refresh(event)
    assert event.available_seats == 10  # not 13


def test_cannot_cancel_after_event_has_started(client, db_session, user_headers):
    event = create_event(db_session, seats=10)
    booking_id = make_booking(client, user_headers, event.id, tickets=3)

    # Simulate time passing: the event started an hour ago.
    event.starts_at = datetime.now(timezone.utc) - timedelta(hours=1)
    db_session.commit()

    response = client.post(cancel_url(booking_id), headers=user_headers)

    assert response.status_code == 409
    db_session.refresh(event)
    assert event.available_seats == 7
    assert db_session.get(Booking, booking_id).status == "confirmed"


def test_cancel_missing_booking_returns_404(client, user_headers):
    response = client.post(cancel_url(999999), headers=user_headers)
    assert response.status_code == 404
    assert response.json()["detail"] == "Booking not found"
