from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.dependencies.auth import get_current_user
from app.dependencies.database import get_db
from app.models.user import User
from app.schemas.booking import BookingResponse, BookingWithEventResponse, BookRequest
from app.services import booking_service
from app.services.event_service import EventNotFoundError

router = APIRouter(prefix="/api", tags=["bookings"])


@router.post(
    "/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_event(
    event_id: int,
    data: BookRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return booking_service.book_tickets(db, user.id, event_id, data.tickets)
    except EventNotFoundError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Event not found")
    except booking_service.EventAlreadyStartedError:
        raise HTTPException(status.HTTP_409_CONFLICT, "Event has already started")
    except booking_service.NotEnoughSeatsError:
        raise HTTPException(status.HTTP_409_CONFLICT, "Not enough seats available")


@router.get("/bookings/me", response_model=list[BookingWithEventResponse])
def my_bookings(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return booking_service.list_user_bookings(db, user.id)


@router.post("/bookings/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return booking_service.cancel_booking(db, user.id, booking_id)
    except booking_service.BookingNotFoundError:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Booking not found")
    except booking_service.BookingAlreadyCancelledError:
        raise HTTPException(status.HTTP_409_CONFLICT, "Booking is already cancelled")
    except booking_service.EventAlreadyStartedError:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Cannot cancel after the event has started"
        )
