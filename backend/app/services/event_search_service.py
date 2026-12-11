from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.event import Event


def _escape_like(value: str) -> str:
    """Make % and _ typed by the user match literally instead of as wildcards."""
    return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _start_of_day(day: date) -> datetime:
    return datetime.combine(day, time.min, tzinfo=timezone.utc)


def search_events(
    db: Session,
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
) -> list[Event]:
    """Upcoming events matching every filter that was given (AND logic)."""
    query = select(Event).where(Event.starts_at > datetime.now(timezone.utc))

    if name:
        query = query.where(Event.name.ilike(f"%{_escape_like(name)}%", escape="\\"))
    if venue:
        query = query.where(Event.venue.ilike(f"%{_escape_like(venue)}%", escape="\\"))
    if category:
        query = query.where(func.lower(Event.category) == category.lower())
    if min_price is not None:
        query = query.where(Event.price >= min_price)
    if max_price is not None:
        query = query.where(Event.price <= max_price)
    if date_from is not None:
        query = query.where(Event.starts_at >= _start_of_day(date_from))
    if date_to is not None:
        # date_to is inclusive, so stop before the start of the next day.
        query = query.where(Event.starts_at < _start_of_day(date_to + timedelta(days=1)))

    return list(db.scalars(query.order_by(Event.starts_at)))
