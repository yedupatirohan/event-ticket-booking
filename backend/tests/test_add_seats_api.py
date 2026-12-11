import pytest

from tests.helpers import create_event


def url(event_id):
    return f"/api/events/{event_id}/add-seats"


def test_admin_can_add_seats(client, db_session, admin_headers):
    event = create_event(db_session, seats=100)

    response = client.post(url(event.id), json={"seats": 50}, headers=admin_headers)

    assert response.status_code == 200
    body = response.json()
    assert body["total_seats"] == 150
    assert body["available_seats"] == 150


def test_add_seats_keeps_already_sold_seats_accounted_for(
    client, db_session, admin_headers
):
    event = create_event(db_session, seats=100)
    event.available_seats = 40  # pretend 60 tickets were already sold
    db_session.commit()

    response = client.post(url(event.id), json={"seats": 50}, headers=admin_headers)

    body = response.json()
    assert body["total_seats"] == 150
    assert body["available_seats"] == 90


def test_add_seats_requires_login(client, db_session):
    event = create_event(db_session)
    assert client.post(url(event.id), json={"seats": 5}).status_code == 401


def test_normal_user_cannot_add_seats(client, db_session, user_headers):
    event = create_event(db_session)
    response = client.post(url(event.id), json={"seats": 5}, headers=user_headers)
    assert response.status_code == 403


def test_add_seats_to_missing_event_returns_404(client, admin_headers):
    response = client.post(url(999999), json={"seats": 5}, headers=admin_headers)
    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


@pytest.mark.parametrize(
    "seats", [0, -5, "many"], ids=["zero", "negative", "not-a-number"]
)
def test_add_seats_rejects_invalid_amounts(client, db_session, admin_headers, seats):
    event = create_event(db_session)
    response = client.post(url(event.id), json={"seats": seats}, headers=admin_headers)
    assert response.status_code == 422
