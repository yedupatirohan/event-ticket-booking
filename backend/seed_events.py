from app.database.session import Base, create_db_engine, create_session_factory
from app.core.config import get_settings
from app.services.demo_data_service import seed_demo_events
import app.models  # noqa: F401  (registers the tables)


def main() -> None:
    engine = create_db_engine(get_settings().database_url)
    Base.metadata.create_all(engine)
    with create_session_factory(engine)() as db:
        created = seed_demo_events(db)
        print(f"Demo events created: {created}")


if __name__ == "__main__":
    main()
