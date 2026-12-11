from datetime import datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Numeric, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base
from app.models.event import Event


class Booking(Base):
    """A purchase of tickets. Stores its own copy of the price paid."""

    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint("ticket_quantity >= 1", name="ck_ticket_quantity_positive"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    event_id: Mapped[int] = mapped_column(ForeignKey("events.id"), index=True)
    ticket_quantity: Mapped[int]
    # Snapshot: stays the same even if the event's price changes later.
    price_per_ticket_at_booking: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    total_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    booking_timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    status: Mapped[str] = mapped_column(String(20), default="confirmed")

    event: Mapped[Event] = relationship()
