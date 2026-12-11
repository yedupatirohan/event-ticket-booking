from app.core.config import get_settings
from app.database.session import Base, create_db_engine, create_session_factory
from app.services.admin_service import ensure_admin
import app.models  # noqa: F401  (registers the tables)


def main() -> None:
    settings = get_settings()
    if not settings.admin_email or not settings.admin_password:
        raise SystemExit("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env first.")
    engine = create_db_engine(settings.database_url)
    Base.metadata.create_all(engine)
    with create_session_factory(engine)() as db:
        admin = ensure_admin(
            db, settings.admin_name, settings.admin_email, settings.admin_password
        )
        print(f"Admin ready: {admin.email}")


if __name__ == "__main__":
    main()
