from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.dependencies.auth import get_current_user, require_admin
from app.dependencies.database import get_db
from app.schemas.event import EventCreate, EventResponse, EventUpdate
from app.services import event_service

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
