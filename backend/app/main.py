from fastapi import FastAPI

from app.api import auth, bookings, events

app = FastAPI(title="Event Ticket Booking")
app.include_router(auth.router)
app.include_router(events.router)
app.include_router(bookings.router)
