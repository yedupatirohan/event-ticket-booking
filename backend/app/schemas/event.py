from datetime import datetime
from decimal import Decimal

from pydantic import AwareDatetime, BaseModel, Field


class EventBase(BaseModel):
    event_code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=50)
    # AwareDatetime rejects datetimes without a timezone (no guessing).
    starts_at: AwareDatetime
    price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)


class EventCreate(EventBase):
    total_seats: int = Field(ge=1)


class EventUpdate(EventBase):
    """No seat fields: seats only change through the add-seats endpoint."""


class EventResponse(BaseModel):
    id: int
    event_code: str
    name: str
    venue: str
    category: str
    starts_at: datetime
    price: Decimal
    total_seats: int
    available_seats: int

    model_config = {"from_attributes": True}


class AddSeatsRequest(BaseModel):
    seats: int = Field(ge=1, le=100000)
