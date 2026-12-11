from decimal import Decimal

import pytest

from app.models.booking import Booking
from app.models.event import Event
from tests.helpers import auth_header, create_event, create_user


def book_url(event_id):
    return f"/api/events/{event_id}/book"


MY_BOOKINGS_URL = "/api/bookings/me"


def test_booking_requires_login(client, db_session):
    event = create_event(db_session)
    assert client.post(book_url(event.id), json={"tickets": 1}).status_code == 401


def test_successful_booking_creates_record_and_reduces_seats(
    client, db_session, user_headers
):
    event = create_event(db_session, seats=100, price="500.00")

    response = client.post(book_url(event.id), json={"tickets": 3}, headers=user_headers)

    assert response.status_code == 201
    body = response.json()
    assert body["status"] == "confirmed"
    assert body["ticket_quantity"] == 3
    assert Decimal(body["price_per_ticket_at_booking"]) == Decimal("500.00")
    assert Decimal(body["total_amount"]) == Decimal("1500.00")

    db_session.refresh(event)
    assert event.available_seats == 97
    assert db_session.query(Booking).count() == 1


def test_booking_price_is_preserved_when_event_price_changes(
    client, db_session, user_headers
):
    event = create_event(db_session, price="500.00")
    booking_id = client.post(
        book_url(event.id), json={"tickets": 2}, headers=user_headers
    ).json()["id"]

    event.price = Decimal("900.00")
    db_session.commit()

    booking = db_session.get(Booking, booking_id)
    assert booking.price_per_ticket_at_booking == Decimal("500.00")
    assert booking.total_amount == Decimal("1000.00")


@pytest.mark.parametrize(
    "tickets", [0, -1, 1.5, "two"], ids=["zero", "negative", "fractional", "text"]
)
def test_invalid_ticket_count_returns_422_and_seats_unchanged(
    client, db_session, user_headers, tickets
):
    event = create_event(db_session, seats=10)

    response = client.post(
        book_url(event.id), json={"tickets": tickets}, headers=user_headers
    )

    assert response.status_code == 422
    db_session.refresh(event)
    assert event.available_seats == 10


def test_booking_more_than_available_returns_409_and_seats_unchanged(
    client, db_session, user_headers
):
    event = create_event(db_session, seats=5)

    response = client.post(book_url(event.id), json={"tickets": 6}, headers=user_headers)

    assert response.status_code == 409
    db_session.refresh(event)
    assert event.available_seats == 5
    assert db_session.query(Booking).count() == 0


def test_booking_the_last_seats_succeeds(client, db_session, user_headers):
    event = create_event(db_session, seats=5)

    response = client.post(book_url(event.id), json={"tickets": 5}, headers=user_headers)

    assert response.status_code == 201
    db_session.refresh(event)
    assert event.available_seats == 0


def test_booking_a_past_event_returns_409(client, db_session, user_headers):
    event = create_event(db_session, days_from_now=-1)

    response = client.post(book_url(event.id), json={"tickets": 1}, headers=user_headers)

    assert response.status_code == 409
    db_session.refresh(event)
    assert event.available_seats == 100
    assert db_session.query(Booking).count() == 0


def test_booking_a_missing_event_returns_404(client, user_headers):
    response = client.post(book_url(999999), json={"tickets": 1}, headers=user_headers)
    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


# ---------- my bookings ----------

def test_my_bookings_requires_login(client):
    assert client.get(MY_BOOKINGS_URL).status_code == 401


def test_my_bookings_shows_only_my_own_newest_first(client, db_session):
    me = create_user(db_session, "me@example.com")
    other = create_user(db_session, "other@example.com")
    first = create_event(db_session, code="E1")
    second = create_event(db_session, code="E2")

    client.post(book_url(first.id), json={"tickets": 1}, headers=auth_header(me))
    client.post(book_url(second.id), json={"tickets": 2}, headers=auth_header(me))
    client.post(book_url(first.id), json={"tickets": 4}, headers=auth_header(other))

    response = client.get(MY_BOOKINGS_URL, headers=auth_header(me))

    assert response.status_code == 200
    bookings = response.json()
    assert len(bookings) == 2
    assert [b["ticket_quantity"] for b in bookings] == [2, 1]  # newest first
    assert bookings[0]["event"]["event_code"] == "E2"
