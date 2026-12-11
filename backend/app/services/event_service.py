from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.booking import Booking
from app.models.event import Event
from app.schemas.event import EventCreate, EventUpdate


class EventNotFoundError(Exception):
    pass


class DuplicateEventCodeError(Exception):
    pass


class EventHasBookingsError(Exception):
    pass


def _code_is_taken(db: Session, code: str, ignore_event_id: int | None = None) -> bool:
    query = select(Event.id).where(Event.event_code == code)
    if ignore_event_id is not None:
        query = query.where(Event.id != ignore_event_id)
    return db.scalar(query) is not None


def create_event(db: Session, data: EventCreate) -> Event:
    if _code_is_taken(db, data.event_code):
        raise DuplicateEventCodeError(data.event_code)
    # A new event starts with every seat available.
    event = Event(**data.model_dump(), available_seats=data.total_seats)
    db.add(event)
    try:
        db.commit()
    except IntegrityError:
        # Two requests raced past the check; the database unique key caught it.
        db.rollback()
        raise DuplicateEventCodeError(data.event_code)
    return event


def list_upcoming_events(db: Session) -> list[Event]:
    now = datetime.now(timezone.utc)
    query = select(Event).where(Event.starts_at > now).order_by(Event.starts_at)
    return list(db.scalars(query))


def update_event(db: Session, event_id: int, data: EventUpdate) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise EventNotFoundError(event_id)
    if _code_is_taken(db, data.event_code, ignore_event_id=event_id):
        raise DuplicateEventCodeError(data.event_code)
    for field, value in data.model_dump().items():
        setattr(event, field, value)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise DuplicateEventCodeError(data.event_code)
    return event


def delete_event(db: Session, event_id: int) -> None:
    event = db.get(Event, event_id)
    if event is None:
        raise EventNotFoundError(event_id)
    # Bookings reference the event, so deleting it would orphan them.
    if db.scalar(select(Booking.id).where(Booking.event_id == event_id)) is not None:
        raise EventHasBookingsError(event_id)
    db.delete(event)
    db.commit()


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    """Increase total and available seats together, under a row lock."""
    # FOR UPDATE locks this event row until we commit, so two admins adding
    # seats at the same moment cannot overwrite each other's change.
    event = db.scalar(select(Event).where(Event.id == event_id).with_for_update())
    if event is None:
        raise EventNotFoundError(event_id)
    event.total_seats += seats
    event.available_seats += seats
    db.commit()
    return event
