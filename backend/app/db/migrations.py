import logging
import re
from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine

logger = logging.getLogger(__name__)


def _add_column_safe(
    conn,
    dialect_name: str,
    table: str,
    column: str,
    pg_type: str,
    sqlite_type: str,
) -> None:
    if dialect_name == "postgresql":
        conn.execute(
            text(f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS {column} {pg_type}")
        )
    else:
        conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {sqlite_type}"))


def ensure_schema_upgrades(db_engine: Engine) -> None:
    """Idempotently add newly introduced columns on pre-existing Render PostgreSQL or SQLite databases."""
    inspector = inspect(db_engine)
    tables = set(inspector.get_table_names())
    dialect = db_engine.dialect.name

    migrations: dict[str, list[tuple[str, str, str]]] = {
        "campuses": [
            ("code", "VARCHAR(48)", "VARCHAR(48)"),
            ("is_active", "BOOLEAN NOT NULL DEFAULT TRUE", "BOOLEAN NOT NULL DEFAULT 1"),
        ],
        "students": [
            ("role", "VARCHAR(32) NOT NULL DEFAULT 'student'", "VARCHAR(32) NOT NULL DEFAULT 'student'"),
            ("campus_id", "INTEGER NULL", "INTEGER NULL"),
            ("is_active", "BOOLEAN NOT NULL DEFAULT TRUE", "BOOLEAN NOT NULL DEFAULT 1"),
            ("token_version", "INTEGER NOT NULL DEFAULT 1", "INTEGER NOT NULL DEFAULT 1"),
        ],
        "announcements": [
            ("author_id", "INTEGER NULL", "INTEGER NULL"),
            ("updated_at", "TIMESTAMPTZ NULL DEFAULT NOW()", "DATETIME NULL"),
        ],
        "events": [
            ("description", "TEXT NOT NULL DEFAULT ''", "TEXT NOT NULL DEFAULT ''"),
        ],
        "benefits": [
            ("category", "VARCHAR(80) NOT NULL DEFAULT 'כללי'", "VARCHAR(80) NOT NULL DEFAULT 'כללי'"),
            ("max_claims", "INTEGER NULL", "INTEGER NULL"),
            ("max_per_user", "INTEGER NOT NULL DEFAULT 1", "INTEGER NOT NULL DEFAULT 1"),
            ("expires_at", "TIMESTAMPTZ NULL", "DATETIME NULL"),
        ],
        "voucher_redemptions": [
            ("redeemed_by_id", "INTEGER NULL", "INTEGER NULL"),
            ("revoke_reason", "TEXT NULL", "TEXT NULL"),
        ],
    }

    with db_engine.begin() as conn:
        for table, columns in migrations.items():
            if table not in tables:
                continue
            existing_cols = {col["name"] for col in inspector.get_columns(table)}
            for col_name, pg_def, sqlite_def in columns:
                if col_name not in existing_cols:
                    logger.info("Migrating schema: adding %s.%s", table, col_name)
                    _add_column_safe(conn, dialect, table, col_name, pg_def, sqlite_def)

        if "announcements" in tables:
            conn.execute(
                text(
                    "UPDATE announcements SET updated_at = created_at WHERE updated_at IS NULL"
                )
            )

        # Backfill unique campus.code values on pre-existing campus rows
        if "campuses" in tables:
            rows = conn.execute(
                text("SELECT id, name, code FROM campuses WHERE code IS NULL OR code = ''")
            ).fetchall()
            known_codes = {
                "המכללה האקדמית תל אביב-יפו": "mta",
                "אוניברסיטת תל אביב": "tau",
                "אוניברסיטת בן-גוריון": "bgu",
            }
            for row in rows:
                cid, cname, _ = row
                slug = known_codes.get(cname)
                if not slug:
                    ascii_part = re.sub(r"[^a-z0-9]+", "-", str(cname).lower()).strip("-")
                    slug = ascii_part or f"campus-{cid}"
                conn.execute(
                    text("UPDATE campuses SET code = :code WHERE id = :id"),
                    {"code": slug, "id": cid},
                )

        # Ensure persistent media_assets table exists idempotently
        if dialect == "postgresql":
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS media_assets (
                        id SERIAL PRIMARY KEY,
                        content_type VARCHAR(64) NOT NULL,
                        data BYTEA NOT NULL,
                        filename VARCHAR(255) NOT NULL DEFAULT 'upload',
                        uploaded_by_id INTEGER NULL REFERENCES students(id) ON DELETE SET NULL,
                        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                    )
                    """
                )
            )
        else:
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS media_assets (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        content_type VARCHAR(64) NOT NULL,
                        data BLOB NOT NULL,
                        filename VARCHAR(255) NOT NULL DEFAULT 'upload',
                        uploaded_by_id INTEGER NULL REFERENCES students(id) ON DELETE SET NULL,
                        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                    )
                    """
                )
            )

        # Ensure persistent site_configs CMS table exists idempotently
        if dialect == "postgresql":
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS site_configs (
                        id VARCHAR(64) PRIMARY KEY,
                        theme_json TEXT NOT NULL DEFAULT '{}',
                        pages_json TEXT NOT NULL DEFAULT '{}',
                        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                        updated_by_id INTEGER NULL REFERENCES students(id) ON DELETE SET NULL
                    )
                    """
                )
            )
        else:
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS site_configs (
                        id VARCHAR(64) PRIMARY KEY,
                        theme_json TEXT NOT NULL DEFAULT '{}',
                        pages_json TEXT NOT NULL DEFAULT '{}',
                        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        updated_by_id INTEGER NULL REFERENCES students(id) ON DELETE SET NULL
                    )
                    """
                )
            )

        # Ensure Multi-Agent persistence tables (agent_runs, agent_proposals) exist idempotently
        if dialect == "postgresql":
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS agent_runs (
                        id SERIAL PRIMARY KEY,
                        triggered_by_id INTEGER NULL REFERENCES students(id) ON DELETE SET NULL,
                        mission_prompt TEXT NOT NULL,
                        status VARCHAR(32) NOT NULL DEFAULT 'running',
                        chief_plan_json TEXT NOT NULL DEFAULT '{}',
                        steps_trace_json TEXT NOT NULL DEFAULT '[]',
                        executive_summary TEXT NOT NULL DEFAULT '',
                        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                        completed_at TIMESTAMPTZ NULL
                    )
                    """
                )
            )
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS agent_proposals (
                        id SERIAL PRIMARY KEY,
                        run_id INTEGER NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
                        agent_role VARCHAR(64) NOT NULL,
                        proposal_type VARCHAR(48) NOT NULL,
                        title VARCHAR(240) NOT NULL,
                        payload_json TEXT NOT NULL DEFAULT '{}',
                        status VARCHAR(32) NOT NULL DEFAULT 'pending',
                        reviewed_by_id INTEGER NULL REFERENCES students(id) ON DELETE SET NULL,
                        reviewed_at TIMESTAMPTZ NULL,
                        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
                    )
                    """
                )
            )
        else:
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS agent_runs (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        triggered_by_id INTEGER NULL REFERENCES students(id) ON DELETE SET NULL,
                        mission_prompt TEXT NOT NULL,
                        status VARCHAR(32) NOT NULL DEFAULT 'running',
                        chief_plan_json TEXT NOT NULL DEFAULT '{}',
                        steps_trace_json TEXT NOT NULL DEFAULT '[]',
                        executive_summary TEXT NOT NULL DEFAULT '',
                        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        completed_at DATETIME NULL
                    )
                    """
                )
            )
            conn.execute(
                text(
                    """
                    CREATE TABLE IF NOT EXISTS agent_proposals (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        run_id INTEGER NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
                        agent_role VARCHAR(64) NOT NULL,
                        proposal_type VARCHAR(48) NOT NULL,
                        title VARCHAR(240) NOT NULL,
                        payload_json TEXT NOT NULL DEFAULT '{}',
                        status VARCHAR(32) NOT NULL DEFAULT 'pending',
                        reviewed_by_id INTEGER NULL REFERENCES students(id) ON DELETE SET NULL,
                        reviewed_at DATETIME NULL,
                        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                    )
                    """
                )
            )
