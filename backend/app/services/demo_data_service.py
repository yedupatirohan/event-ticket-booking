from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy.orm import Session

from app.schemas.event import EventCreate
from app.services import event_service

# (code, name, venue, category, days from now, hour (UTC), price, seats)
DEMO_EVENTS = [
    ("DEMO-ROCK", "Rock Revival Night", "City Arena, Hyderabad", "concert", 6, 13, "1500.00", 300),
    ("DEMO-JAZZ", "Midnight Jazz Session", "Blue Note Lounge, Vijayawada", "concert", 9, 15, "800.00", 80),
    ("DEMO-COMEDY", "Stand-up Special", "Laugh Factory, Bengaluru", "comedy", 12, 14, "600.00", 150),
    ("DEMO-PLAY", "The Last Train - Live Theatre", "Ravindra Bharathi, Hyderabad", "theatre", 15, 13, "450.00", 200),
    ("DEMO-CRICKET", "Premier League Cricket Final", "Stadium Ground, Visakhapatnam", "sports", 20, 9, "2500.00", 1000),
    ("DEMO-FEST", "Spring Food and Music Festival", "Riverfront Park, Amaravati", "festival", 28, 11, "300.00", 500),
    ("DEMO-WORKSHOP", "Photography Masterclass", "Art Studio, Chennai", "workshop", 35, 5, "1200.00", 40),
    ("DEMO-GALA", "Charity Gala Dinner", "Grand Hall, Mumbai", "gala", 45, 14, "5000.00", 8),
]


def seed_demo_events(db: Session) -> int:
    """Create the demo events that do not exist yet; return how many were created."""
    today = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    created = 0
    for code, name, venue, category, days, hour, price, seats in DEMO_EVENTS:
        starts_at = (today + timedelta(days=days)).replace(hour=hour)
        data = EventCreate(
            event_code=code,
            name=name,
            venue=venue,
            category=category,
            starts_at=starts_at,
            price=Decimal(price),
            total_seats=seats,
        )
        try:
            event_service.create_event(db, data)
            created += 1
        except event_service.DuplicateEventCodeError:
            continue
    return created
