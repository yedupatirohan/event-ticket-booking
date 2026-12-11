import threading
import time
from concurrent.futures import ThreadPoolExecutor

import pytest
from sqlalchemy import event

from app.core.config import get_settings
from app.database.session import Base, create_db_engine, create_session_factory
from app.models.booking import Booking
from app.models.event import Event
from app.services import booking_service
from tests.helpers import create_event, create_user

THREADS = 10
SEATS = 3


@pytest.fixture()
def concurrency_setup():
    """Real committed data and a session factory that each thread can use."""
    engine = create_db_engine(get_settings().test_database_url)
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    factory = create_session_factory(engine)

    @event.listens_for(engine, "after_cursor_execute")
    def widen_the_race_window(conn, cursor, statement, parameters, context, executemany):
        # Pause after reading an event row, so unlocked threads overlap.
        if statement.lstrip().upper().startswith("SELECT") and "FROM events" in statement:
            time.sleep(0.05)

    with factory() as setup_session:
        event_id = create_event(setup_session, seats=SEATS).id
        user_ids = [
            create_user(setup_session, f"user{i}@example.com").id
            for i in range(THREADS)
        ]

    yield factory, event_id, user_ids

    Base.metadata.drop_all(engine)
    engine.dispose()


def test_concurrent_bookings_never_oversell(concurrency_setup):
    factory, event_id, user_ids = concurrency_setup
    # The barrier makes all threads start at the same moment.
    barrier = threading.Barrier(THREADS)

    def try_to_book(user_id):
        # Each thread has its own session, like a separate web request.
        with factory() as session:
            barrier.wait()
            try:
                booking_service.book_tickets(session, user_id, event_id, 1)
                return "booked"
            except booking_service.NotEnoughSeatsError:
                return "sold_out"

    with ThreadPoolExecutor(max_workers=THREADS) as pool:
        results = list(pool.map(try_to_book, user_ids))

    assert results.count("booked") == SEATS
    assert results.count("sold_out") == THREADS - SEATS

    with factory() as session:
        event = session.get(Event, event_id)
        assert event.available_seats == 0
        assert session.query(Booking).count() == SEATS
