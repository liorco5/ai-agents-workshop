import logging
from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine

logger = logging.getLogger(__name__)


def ensure_schema_upgrades(db_engine: Engine) -> None:
    """Safely add newly introduced columns on pre-existing SQLite or PostgreSQL databases."""
    inspector = inspect(db_engine)
    tables = set(inspector.get_table_names())
    if "students" not in tables:
        return

    existing_cols = {col["name"] for col in inspector.get_columns("students")}

    with db_engine.begin() as conn:
        if "role" not in existing_cols:
            logger.info("Adding missing column students.role")
            conn.execute(
                text(
                    "ALTER TABLE students ADD COLUMN role VARCHAR(32) NOT NULL DEFAULT 'student'"
                )
            )
        if "campus_id" not in existing_cols:
            logger.info("Adding missing column students.campus_id")
            conn.execute(
                text("ALTER TABLE students ADD COLUMN campus_id INTEGER NULL")
            )
