"""
Idempotent PostgreSQL initialization and Alembic reconciliation entrypoint.

Designed to run safely before Uvicorn starts in both fresh and existing
deployments without modifying existing data or failing on duplicate objects.
"""

import logging
import os
import sys
import time
from pathlib import Path
from typing import Dict, List, Set

import psycopg2
from alembic import command
from alembic.config import Config
from alembic.script import ScriptDirectory

from backend.app.config.settings import settings

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [db-init] %(levelname)s: %(message)s",
)
logger = logging.getLogger("postcraft.db_init")

REPO_ROOT = Path(__file__).resolve().parents[3]
BACKEND_DIR = REPO_ROOT / "backend"
SCHEMA_SQL_PATH = BACKEND_DIR / "database" / "schema.sql"
PUBLISHING_SQL_PATH = BACKEND_DIR / "database" / "migrations" / "002_multi_platform_publishing.sql"
ALEMBIC_INI_PATH = BACKEND_DIR / "alembic.ini"
ALEMBIC_SCRIPT_DIR = BACKEND_DIR / "alembic"

ADVISORY_LOCK_KEY = 84202612
BASELINE_REVISION = "0001_existing_baseline"
V2_REVISION = "0002_content_versioning"

REQUIRED_BASE_TABLES = (
    "source_imports",
    "source_rows",
    "clusters",
    "keywords",
    "source_headlines",
    "social_content",
    "content_calendar",
    "seo_landing_pages",
    "campaign_shortlist",
    "generation_jobs",
    "generated_intents",
    "poster_content",
    "image_assets",
    "posters",
)

REQUIRED_PUBLISHING_TABLES = (
    "social_connections",
    "published_posts",
    "post_platform_statuses",
)

V2_REQUIRED_TABLES: Dict[str, Set[str]] = {
    "bulk_generation_batches": {
        "batch_id",
        "source_filename",
        "sheet_name",
        "total_rows",
        "completed_rows",
        "failed_rows",
        "status",
        "created_at",
        "completed_at",
    },
    "generated_contents": {
        "content_id",
        "source_mode",
        "batch_id",
        "keyword_id",
        "topic",
        "category",
        "template_id",
        "platform",
        "format_id",
        "review_status",
        "current_version_number",
        "is_archived",
        "created_at",
        "updated_at",
    },
    "content_versions": {
        "version_id",
        "content_id",
        "version_number",
        "origin",
        "restored_from_version_id",
        "model_used",
        "headline",
        "subheadline",
        "description",
        "bullet_points",
        "cta",
        "secondary_message",
        "linkedin_caption",
        "hashtags",
        "raw_payload",
        "change_summary",
        "created_by",
        "created_at",
    },
    "content_reviews": {
        "review_id",
        "content_id",
        "version_id",
        "from_status",
        "to_status",
        "reviewer_name",
        "feedback",
        "created_at",
    },
}

V2_POSTERS_COLUMNS = {"content_id", "version_id"}

VIEW_MARKER = "CREATE OR REPLACE VIEW public.v_commercial_keywords"


def wait_for_postgres(max_retries: int = 20, delay_seconds: float = 1.5) -> None:
    """Wait until PostgreSQL accepts connections and responds to SELECT 1."""
    last_err: Exception | None = None
    for attempt in range(1, max_retries + 1):
        try:
            conn = psycopg2.connect(**settings.db_config, connect_timeout=3)
            try:
                with conn.cursor() as cur:
                    cur.execute("SELECT 1;")
                    cur.fetchone()
            finally:
                conn.close()
            logger.info("PostgreSQL is ready (attempt %d/%d).", attempt, max_retries)
            return
        except Exception as exc:
            last_err = exc
            logger.info(
                "Waiting for PostgreSQL (%d/%d): %s",
                attempt,
                max_retries,
                exc,
            )
            if attempt < max_retries:
                time.sleep(delay_seconds)
    raise RuntimeError(
        f"PostgreSQL did not become ready after {max_retries} attempts: {last_err}"
    )


def _get_public_tables(cur) -> Set[str]:
    cur.execute(
        """
        SELECT table_name
        FROM information_schema.tables
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
        """
    )
    return {row[0] for row in cur.fetchall()}


def _get_public_views(cur) -> Set[str]:
    cur.execute(
        """
        SELECT table_name
        FROM information_schema.views
        WHERE table_schema = 'public';
        """
    )
    return {row[0] for row in cur.fetchall()}


def _get_table_columns(cur, table_name: str) -> Set[str]:
    cur.execute(
        """
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = %s;
        """,
        (table_name,),
    )
    return {row[0] for row in cur.fetchall()}


def _execute_sql_file_statements(conn, sql_text: str) -> None:
    with conn.cursor() as cur:
        cur.execute(sql_text)
    conn.commit()


def apply_base_and_publishing_sql(conn) -> None:
    """Apply idempotent base schema, v_commercial_keywords view, and publishing DDL."""
    if not SCHEMA_SQL_PATH.is_file():
        raise FileNotFoundError(f"Missing schema file: {SCHEMA_SQL_PATH}")
    if not PUBLISHING_SQL_PATH.is_file():
        raise FileNotFoundError(f"Missing publishing SQL file: {PUBLISHING_SQL_PATH}")

    schema_sql = SCHEMA_SQL_PATH.read_text(encoding="utf-8")
    if VIEW_MARKER in schema_sql:
        tables_sql, view_sql = schema_sql.split(VIEW_MARKER, 1)
        view_sql = f"{VIEW_MARKER}{view_sql}"
    else:
        tables_sql, view_sql = schema_sql, ""

    logger.info("Applying idempotent base tables from %s ...", SCHEMA_SQL_PATH.name)
    _execute_sql_file_statements(conn, tables_sql)

    with conn.cursor() as cur:
        existing_views = _get_public_views(cur)

    if "v_commercial_keywords" not in existing_views:
        if not view_sql.strip():
            raise RuntimeError(
                "v_commercial_keywords is missing from database and schema.sql."
            )
        logger.info("Creating missing view public.v_commercial_keywords ...")
        _execute_sql_file_statements(conn, view_sql)
    else:
        logger.info("View public.v_commercial_keywords already exists; skipping.")

    logger.info("Applying idempotent publishing DDL from %s ...", PUBLISHING_SQL_PATH.name)
    publishing_sql = PUBLISHING_SQL_PATH.read_text(encoding="utf-8")
    _execute_sql_file_statements(conn, publishing_sql)


def _build_alembic_config() -> Config:
    if str(REPO_ROOT) not in sys.path:
        sys.path.insert(0, str(REPO_ROOT))
    cfg = Config(str(ALEMBIC_INI_PATH))
    cfg.set_main_option("script_location", str(ALEMBIC_SCRIPT_DIR))
    return cfg


def _inspect_v2_schema(cur) -> Dict[str, object]:
    tables = _get_public_tables(cur)
    present_v2_tables = [t for t in V2_REQUIRED_TABLES if t in tables]
    missing_v2_tables = [t for t in V2_REQUIRED_TABLES if t not in tables]

    missing_columns: Dict[str, List[str]] = {}
    for table_name in present_v2_tables:
        cols = _get_table_columns(cur, table_name)
        missing = sorted(V2_REQUIRED_TABLES[table_name] - cols)
        if missing:
            missing_columns[table_name] = missing

    posters_cols = _get_table_columns(cur, "posters") if "posters" in tables else set()
    missing_posters_cols = sorted(V2_POSTERS_COLUMNS - posters_cols)

    return {
        "has_alembic_version": "alembic_version" in tables,
        "present_v2_tables": present_v2_tables,
        "missing_v2_tables": missing_v2_tables,
        "missing_columns": missing_columns,
        "missing_posters_cols": missing_posters_cols,
    }


def reconcile_and_upgrade_alembic(conn) -> None:
    """Safely reconcile Alembic state across fresh, legacy, and manual v2 databases."""
    cfg = _build_alembic_config()
    with conn.cursor() as cur:
        state = _inspect_v2_schema(cur)
        alembic_revs: List[str] = []
        if state["has_alembic_version"]:
            cur.execute("SELECT version_num FROM alembic_version;")
            alembic_revs = [r[0] for r in cur.fetchall()]
    conn.commit()

    if state["has_alembic_version"] and alembic_revs:
        logger.info("Existing alembic_version detected (%s). Running upgrade head ...", alembic_revs)
        command.upgrade(cfg, "head")
        return

    present_v2 = state["present_v2_tables"]
    missing_v2 = state["missing_v2_tables"]
    missing_cols = state["missing_columns"]
    missing_posters = state["missing_posters_cols"]

    if not present_v2 and len(missing_posters) == len(V2_POSTERS_COLUMNS):
        logger.info(
            "No v2 tables or alembic_version found. Stamping %s and upgrading to head ...",
            BASELINE_REVISION,
        )
        command.stamp(cfg, BASELINE_REVISION)
        command.upgrade(cfg, "head")
        return

    if not missing_v2 and not missing_cols and not missing_posters:
        logger.info(
            "Complete v2 schema detected without alembic_version. Stamping %s and upgrading to head ...",
            V2_REVISION,
        )
        command.stamp(cfg, V2_REVISION)
        command.upgrade(cfg, "head")
        return

    raise RuntimeError(
        "Incomplete or inconsistent v2 database schema detected without a valid alembic_version. "
        f"present_v2_tables={present_v2}, missing_v2_tables={missing_v2}, "
        f"missing_columns={missing_cols}, missing_posters_columns={missing_posters}. "
        "Refusing to stamp or overwrite partial schema; inspect and repair manually."
    )


def verify_database_objects(conn) -> None:
    """Verify all required base, publishing, v2 tables, view, columns, and Alembic head."""
    cfg = _build_alembic_config()
    head_rev = ScriptDirectory.from_config(cfg).get_current_head()

    with conn.cursor() as cur:
        tables = _get_public_tables(cur)
        views = _get_public_views(cur)

        missing_base = [t for t in REQUIRED_BASE_TABLES if t not in tables]
        missing_pub = [t for t in REQUIRED_PUBLISHING_TABLES if t not in tables]
        v2_state = _inspect_v2_schema(cur)

        cur.execute("SELECT version_num FROM alembic_version;")
        revs = [r[0] for r in cur.fetchall()]

    errors: List[str] = []
    if missing_base:
        errors.append(f"Missing base tables: {missing_base}")
    if "v_commercial_keywords" not in views:
        errors.append("Missing view: v_commercial_keywords")
    if missing_pub:
        errors.append(f"Missing publishing tables: {missing_pub}")
    if v2_state["missing_v2_tables"]:
        errors.append(f"Missing v2 tables: {v2_state['missing_v2_tables']}")
    if v2_state["missing_columns"]:
        errors.append(f"Missing v2 columns: {v2_state['missing_columns']}")
    if v2_state["missing_posters_cols"]:
        errors.append(f"Missing posters columns: {v2_state['missing_posters_cols']}")
    if head_rev not in revs:
        errors.append(f"Alembic version mismatch: expected {head_rev}, got {revs}")

    if errors:
        raise RuntimeError("Database verification failed: " + "; ".join(errors))

    logger.info(
        "Database verification passed (tables=%d, v_commercial_keywords=present, alembic=%s).",
        len(tables),
        revs,
    )


def ensure_posters_poster_content_id_nullable(conn) -> None:
    """Ensure posters.poster_content_id allows NULL for v2 content_id/version_id posters."""
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'posters'
              AND column_name = 'poster_content_id';
            """
        )
        row = cur.fetchone()
        if row and row[0] == "NO":
            logger.info("Dropping NOT NULL constraint on public.posters.poster_content_id ...")
            cur.execute("ALTER TABLE public.posters ALTER COLUMN poster_content_id DROP NOT NULL;")
            conn.commit()


def init_db() -> None:
    """Coordinate PostgreSQL readiness, advisory locking, schema init, and Alembic."""
    max_retries = int(os.environ.get("DB_INIT_MAX_RETRIES", "20"))
    retry_delay = float(os.environ.get("DB_INIT_RETRY_DELAY", "1.5"))

    wait_for_postgres(max_retries=max_retries, delay_seconds=retry_delay)

    lock_conn = psycopg2.connect(**settings.db_config, connect_timeout=5)
    lock_conn.autocommit = True
    try:
        with lock_conn.cursor() as lock_cur:
            logger.info("Acquiring PostgreSQL advisory lock (%d) ...", ADVISORY_LOCK_KEY)
            lock_cur.execute("SELECT pg_advisory_lock(%s);", (ADVISORY_LOCK_KEY,))

        work_conn = psycopg2.connect(**settings.db_config, connect_timeout=5)
        try:
            apply_base_and_publishing_sql(work_conn)
            reconcile_and_upgrade_alembic(work_conn)
            ensure_posters_poster_content_id_nullable(work_conn)
            verify_database_objects(work_conn)
        finally:
            work_conn.close()
    finally:
        try:
            with lock_conn.cursor() as lock_cur:
                lock_cur.execute("SELECT pg_advisory_unlock(%s);", (ADVISORY_LOCK_KEY,))
                logger.info("Released PostgreSQL advisory lock (%d).", ADVISORY_LOCK_KEY)
        finally:
            lock_conn.close()


if __name__ == "__main__":
    try:
        init_db()
    except Exception as exc:
        logger.error("Database initialization failed: %s", exc)
        sys.exit(1)

