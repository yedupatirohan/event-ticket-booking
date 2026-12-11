from datetime import datetime, timedelta, timezone

from tests.helpers import create_event

SEARCH_URL = "/api/events/search"


def codes(response):
    return sorted(event["event_code"] for event in response.json())


def seed_events(db):
    create_event(db, "ROCK", 3, price="500.00", name="Rock Night",
                 venue="City Arena", category="concert")
    create_event(db, "TECH", 10, price="2000.00", name="PyCon India",
                 venue="Convention Hall", category="conference")
    create_event(db, "CRIC", 20, price="1000.00", name="Cricket Final",
                 venue="National Stadium", category="sports")
    create_event(db, "OLD", -2, price="500.00", name="Old Rock Night",
                 venue="City Arena", category="concert")  # already started


def test_search_requires_login(client):
    assert client.get(SEARCH_URL).status_code == 401


def test_search_without_filters_returns_all_upcoming(client, db_session, user_headers):
    seed_events(db_session)
    response = client.get(SEARCH_URL, headers=user_headers)

    assert response.status_code == 200
    assert codes(response) == ["CRIC", "ROCK", "TECH"]  # OLD is in the past


def test_search_by_name_is_partial_and_case_insensitive(client, db_session, user_headers):
    seed_events(db_session)
    response = client.get(SEARCH_URL, params={"name": "pycon"}, headers=user_headers)
    assert codes(response) == ["TECH"]


def test_search_by_venue_is_partial_and_case_insensitive(client, db_session, user_headers):
    seed_events(db_session)
    response = client.get(SEARCH_URL, params={"venue": "stadium"}, headers=user_headers)
    assert codes(response) == ["CRIC"]


def test_search_by_category_is_case_insensitive(client, db_session, user_headers):
    seed_events(db_session)
    response = client.get(SEARCH_URL, params={"category": "CONCERT"}, headers=user_headers)
    assert codes(response) == ["ROCK"]  # OLD excluded: already started


def test_search_by_price_range_is_inclusive(client, db_session, user_headers):
    seed_events(db_session)
    response = client.get(
        SEARCH_URL,
        params={"min_price": "1000.00", "max_price": "2000.00"},
        headers=user_headers,
    )
    assert codes(response) == ["CRIC", "TECH"]


def test_search_by_date_range_is_inclusive(client, db_session, user_headers):
    seed_events(db_session)
    today = datetime.now(timezone.utc).date()
    response = client.get(
        SEARCH_URL,
        params={
            "date_from": (today + timedelta(days=5)).isoformat(),
            "date_to": (today + timedelta(days=15)).isoformat(),
        },
        headers=user_headers,
    )
    assert codes(response) == ["TECH"]  # the +10 day event only


def test_search_filters_combine_with_and(client, db_session, user_headers):
    seed_events(db_session)
    response = client.get(
        SEARCH_URL,
        params={"category": "concert", "max_price": "100.00"},
        headers=user_headers,
    )
    assert response.status_code == 200
    assert codes(response) == []


def test_search_rejects_min_price_above_max_price(client, user_headers):
    response = client.get(
        SEARCH_URL,
        params={"min_price": "900", "max_price": "100"},
        headers=user_headers,
    )
    assert response.status_code == 422


def test_search_rejects_date_from_after_date_to(client, user_headers):
    response = client.get(
        SEARCH_URL,
        params={"date_from": "2030-02-01", "date_to": "2030-01-01"},
        headers=user_headers,
    )
    assert response.status_code == 422
