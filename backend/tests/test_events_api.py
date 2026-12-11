from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from app.models.booking import Booking
from app.models.event import Event
from tests.helpers import create_event, create_user

EVENTS_URL = "/api/events"


def valid_payload(**overrides):
    payload = {
        "event_code": "ROCK-2030",
        "name": "Rock Night",
        "venue": "City Arena",
        "category": "concert",
        "starts_at": (datetime.now(timezone.utc) + timedelta(days=10)).isoformat(),
        "price": "500.00",
        "total_seats": 100,
    }
    payload.update(overrides)
    return payload


# ---------- create ----------

def test_admin_can_create_event(client, admin_headers):
    response = client.post(EVENTS_URL, json=valid_payload(), headers=admin_headers)

    assert response.status_code == 201
    body = response.json()
    assert body["event_code"] == "ROCK-2030"
    assert Decimal(body["price"]) == Decimal("500.00")
    assert body["total_seats"] == 100
    assert body["available_seats"] == 100


def test_create_event_requires_login(client):
    assert client.post(EVENTS_URL, json=valid_payload()).status_code == 401


def test_normal_user_cannot_create_event(client, user_headers):
    response = client.post(EVENTS_URL, json=valid_payload(), headers=user_headers)
    assert response.status_code == 403


def test_duplicate_event_code_returns_409(client, admin_headers):
    client.post(EVENTS_URL, json=valid_payload(), headers=admin_headers)
    response = client.post(EVENTS_URL, json=valid_payload(), headers=admin_headers)
    assert response.status_code == 409


@pytest.mark.parametrize(
    "overrides",
    [
        {"total_seats": 0},
        {"price": "-5.00"},
        {"name": ""},
        {"starts_at": "2030-01-01T10:00:00"},  # no timezone
    ],
    ids=["zero-seats", "negative-price", "empty-name", "naive-datetime"],
)
def test_create_event_rejects_invalid_data(client, admin_headers, overrides):
    response = client.post(
        EVENTS_URL, json=valid_payload(**overrides), headers=admin_headers
    )
    assert response.status_code == 422


# ---------- list ----------

def test_list_events_requires_login(client):
    assert client.get(EVENTS_URL).status_code == 401


def test_list_shows_only_upcoming_events_soonest_first(
    client, db_session, user_headers
):
    create_event(db_session, code="LATER", days_from_now=5)
    create_event(db_session, code="SOON", days_from_now=2)
    create_event(db_session, code="PAST", days_from_now=-1)

    response = client.get(EVENTS_URL, headers=user_headers)

    assert response.status_code == 200
    assert [e["event_code"] for e in response.json()] == ["SOON", "LATER"]


# ---------- update ----------

def test_admin_can_update_event_but_seats_are_untouched(
    client, db_session, admin_headers
):
    event = create_event(db_session, code="EVT-1", seats=50)

    payload = valid_payload(event_code="EVT-1", name="Renamed", price="750.00")
    response = client.put(
        f"{EVENTS_URL}/{event.id}", json=payload, headers=admin_headers
    )

    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "Renamed"
    assert Decimal(body["price"]) == Decimal("750.00")
    assert body["total_seats"] == 50  # seats only change through add-seats
    assert body["available_seats"] == 50


def test_normal_user_cannot_update_event(client, db_session, user_headers):
    event = create_event(db_session)
    response = client.put(
        f"{EVENTS_URL}/{event.id}", json=valid_payload(), headers=user_headers
    )
    assert response.status_code == 403


def test_update_missing_event_returns_404(client, admin_headers):
    response = client.put(
        f"{EVENTS_URL}/999999", json=valid_payload(), headers=admin_headers
    )
    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


def test_update_to_another_events_code_returns_409(
    client, db_session, admin_headers
):
    create_event(db_session, code="TAKEN")
    other = create_event(db_session, code="MINE")

    response = client.put(
        f"{EVENTS_URL}/{other.id}",
        json=valid_payload(event_code="TAKEN"),
        headers=admin_headers,
    )
    assert response.status_code == 409


# ---------- delete ----------

def test_admin_can_delete_event(client, db_session, admin_headers):
    event = create_event(db_session)
    event_id = event.id

    response = client.delete(f"{EVENTS_URL}/{event_id}", headers=admin_headers)

    assert response.status_code == 204
    assert db_session.get(Event, event_id) is None


def test_normal_user_cannot_delete_event(client, db_session, user_headers):
    event = create_event(db_session)
    response = client.delete(f"{EVENTS_URL}/{event.id}", headers=user_headers)
    assert response.status_code == 403


def test_delete_missing_event_returns_404(client, admin_headers):
    response = client.delete(f"{EVENTS_URL}/999999", headers=admin_headers)
    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


def test_cannot_delete_event_that_has_bookings(client, db_session, admin_headers):
    event = create_event(db_session)
    buyer = create_user(db_session, "buyer@example.com")
    db_session.add(
        Booking(
            user_id=buyer.id,
            event_id=event.id,
            ticket_quantity=1,
            price_per_ticket_at_booking=Decimal("500.00"),
            total_amount=Decimal("500.00"),
        )
    )
    db_session.commit()

    response = client.delete(f"{EVENTS_URL}/{event.id}", headers=admin_headers)

    assert response.status_code == 409
