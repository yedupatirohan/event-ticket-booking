from fastapi import FastAPI

from app.api import auth

app = FastAPI(title="Event Ticket Booking")
app.include_router(auth.router)
