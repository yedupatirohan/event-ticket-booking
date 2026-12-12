from datetime import datetime, timezone

from sqlalchemy import func, select

from app.models.event import Event
from app.services.demo_data_service import seed_demo_events


def count_events(db):
    return db.scalar(select(func.count()).select_from(Event))


def test_seed_creates_varied_events(db_session):
    created = seed_demo_events(db_session)

    assert created >= 6
    assert count_events(db_session) == created
    events = list(db_session.scalars(select(Event)))
    assert len({e.category for e in events}) >= 3
    assert len({e.event_code for e in events}) == created


def test_seed_events_are_all_upcoming(db_session):
    seed_demo_events(db_session)

    now = datetime.now(timezone.utc)
    for event in db_session.scalars(select(Event)):
        assert event.starts_at > now


def test_seed_is_safe_to_run_twice(db_session):
    first = seed_demo_events(db_session)

    assert seed_demo_events(db_session) == 0
    assert count_events(db_session) == first


def test_seed_starts_with_all_seats_free_and_one_small_event(db_session):
    seed_demo_events(db_session)

    events = list(db_session.scalars(select(Event)))
    assert all(e.available_seats == e.total_seats for e in events)
    assert any(e.total_seats <= 10 for e in events)
