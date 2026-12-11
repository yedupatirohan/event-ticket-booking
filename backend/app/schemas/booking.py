from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field, StrictInt

from app.schemas.event import EventResponse


class BookRequest(BaseModel):
    # StrictInt: only whole JSON numbers; "2", 1.5 and true are rejected.
    tickets: StrictInt = Field(ge=1, le=10000)


class BookingResponse(BaseModel):
    id: int
    event_id: int
    ticket_quantity: int
    price_per_ticket_at_booking: Decimal
    total_amount: Decimal
    booking_timestamp: datetime
    status: str

    model_config = {"from_attributes": True}


class BookingWithEventResponse(BookingResponse):
    event: EventResponse
