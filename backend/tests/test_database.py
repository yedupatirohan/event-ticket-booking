from sqlalchemy import text

from app.core.config import get_settings
from app.database.session import create_db_engine


def test_can_connect_to_test_database():
    engine = create_db_engine(get_settings().test_database_url)

    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1")).scalar()

    assert result == 1
