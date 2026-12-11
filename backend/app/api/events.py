from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.dependencies.auth import get_current_user, require_admin
from app.dependencies.database import get_db
from app.schemas.event import AddSeatsRequest, EventCreate, EventResponse, EventUpdate
from app.services import event_search_service, event_service

router = APIRouter(prefix="/api/events", tags=["events"])

NOT_FOUND = "Event not found"


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_event(data: EventCreate, db: Session = Depends(get_db)):
    try:
        return event_service.create_event(db, data)
    except event_service.DuplicateEventCodeError:
        raise HTTPException(status.HTTP_409_CONFLICT, "Event code already exists")


@router.get(
    "",
    response_model=list[EventResponse],
    dependencies=[Depends(get_current_user)],
)
def list_events(db: Session = Depends(get_db)):
    return event_service.list_upcoming_events(db)


@router.get(
    "/search",
    response_model=list[EventResponse],
    dependencies=[Depends(get_current_user)],
)
def search_events(
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    min_price: Decimal | None = None,
    max_price: Decimal | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    db: Session = Depends(get_db),
):
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(422, "min_price cannot exceed max_price")
    if date_from is not None and date_to is not None and date_from > date_to:
        raise HTTPException(422, "date_from cannot be after date_to")
    return event_search_service.search_events(
        db, name, venue, category, min_price, max_price, date_from, date_to
    )


@router.put(
    "/{event_id}",
    response_model=EventResponse,
    dependencies=[Depends(require_admin)],
)
def update_event(event_id: int, data: EventUpdate, db: Session = Depends(get_db)):
    try:
        return event_service.update_event(db, event_id, data)
    except event_service.EventNotFoundError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND)
    except event_service.DuplicateEventCodeError:
        raise HTTPException(status.HTTP_409_CONFLICT, "Event code already exists")


@router.delete(
    "/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_event(event_id: int, db: Session = Depends(get_db)):
    try:
        event_service.delete_event(db, event_id)
    except event_service.EventNotFoundError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND)
    except event_service.EventHasBookingsError:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Cannot delete an event that has bookings"
        )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{event_id}/add-seats",
    response_model=EventResponse,
    dependencies=[Depends(require_admin)],
)
def add_seats(event_id: int, data: AddSeatsRequest, db: Session = Depends(get_db)):
    try:
        return event_service.add_seats(db, event_id, data.seats)
    except event_service.EventNotFoundError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, NOT_FOUND)
