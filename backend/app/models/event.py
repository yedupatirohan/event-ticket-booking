from datetime import datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, DateTime, Numeric, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database.session import Base


class Event(Base):
    """A bookable event. available_seats is what is left to sell."""

    __tablename__ = "events"
    # Last line of defence: the database itself refuses impossible seat counts.
    __table_args__ = (
        CheckConstraint("available_seats >= 0", name="ck_available_seats_non_negative"),
        CheckConstraint("total_seats >= 0", name="ck_total_seats_non_negative"),
        CheckConstraint("available_seats <= total_seats", name="ck_available_lte_total"),
        CheckConstraint("price >= 0", name="ck_price_non_negative"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    event_code: Mapped[str] = mapped_column(String(50), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(200), index=True)
    venue: Mapped[str] = mapped_column(String(200), index=True)
    category: Mapped[str] = mapped_column(String(50), index=True)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    total_seats: Mapped[int]
    available_seats: Mapped[int]
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
