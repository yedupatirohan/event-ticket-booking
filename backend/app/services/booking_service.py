from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.booking import Booking
from app.models.event import Event
from app.services.event_service import EventNotFoundError


class EventAlreadyStartedError(Exception):
    pass


class NotEnoughSeatsError(Exception):
    pass


def book_tickets(db: Session, user_id: int, event_id: int, tickets: int) -> Booking:
    """Book tickets atomically: check, decrement seats and insert in one transaction."""
    # FOR UPDATE locks the event row until commit/rollback. A concurrent request
    # for the same event waits here, then sees the already-reduced seat count.
    # populate_existing makes sure we read fresh values after the lock is won.
    event = db.scalar(
        select(Event)
        .where(Event.id == event_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    if event is None:
        db.rollback()
        raise EventNotFoundError(event_id)
    if event.starts_at <= datetime.now(timezone.utc):
        db.rollback()
        raise EventAlreadyStartedError(event_id)
    if tickets > event.available_seats:
        db.rollback()
        raise NotEnoughSeatsError(event_id)

    event.available_seats -= tickets
    booking = Booking(
        user_id=user_id,
        event_id=event.id,
        ticket_quantity=tickets,
        price_per_ticket_at_booking=event.price,  # snapshot of today's price
        total_amount=event.price * tickets,
        status="confirmed",
    )
    db.add(booking)
    db.commit()  # seats and booking are saved together, and the lock is released
    return booking


def list_user_bookings(db: Session, user_id: int) -> list[Booking]:
    query = (
        select(Booking)
        .where(Booking.user_id == user_id)
        .options(joinedload(Booking.event))
        .order_by(Booking.booking_timestamp.desc(), Booking.id.desc())
    )
    return list(db.scalars(query))


class BookingNotFoundError(Exception):
    pass


class BookingAlreadyCancelledError(Exception):
    pass


def cancel_booking(db: Session, user_id: int, booking_id: int) -> Booking:
    """Cancel the caller's own booking and give its seats back, atomically."""
    booking = db.get(Booking, booking_id)
    # Someone else's booking looks exactly like a missing one (no information leak).
    if booking is None or booking.user_id != user_id:
        db.rollback()
        raise BookingNotFoundError(booking_id)

    # Lock the event row first (same lock order as booking), then re-read the
    # booking so a concurrent cancel cannot restore the seats twice.
    event = db.scalar(
        select(Event)
        .where(Event.id == booking.event_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    db.refresh(booking)

    if booking.status == "cancelled":
        db.rollback()
        raise BookingAlreadyCancelledError(booking_id)
    if event.starts_at <= datetime.now(timezone.utc):
        db.rollback()
        raise EventAlreadyStartedError(booking.event_id)

    booking.status = "cancelled"
    event.available_seats += booking.ticket_quantity
    db.commit()
    return booking
