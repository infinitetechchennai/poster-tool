"""
Persistence repository for multi-platform publishing, scheduling, and OAuth connections.
Uses PostgreSQL as primary store and falls back to local SQLite if PostgreSQL is unavailable.
"""

import json
import logging
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import psycopg2
from psycopg2.extras import Json

from backend.app.config.settings import settings

logger = logging.getLogger(__name__)

_DEFAULT_SQLITE_PATH = os.path.join(
    os.path.dirname(__file__), "..", "..", "..", "database", "publishing_local.db"
)


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _iso(dt: Optional[datetime]) -> Optional[str]:
    if dt is None:
        return None
    if isinstance(dt, str):
        return dt
    return dt.astimezone(timezone.utc).isoformat()


def _parse_dt(val: Any) -> Optional[datetime]:
    if val is None or isinstance(val, datetime):
        return val
    if isinstance(val, str):
        s = val.strip()
        if s.endswith("Z"):
            s = s[:-1] + "+00:00"
        return datetime.fromisoformat(s)
    return None


class PublishingRepository:
    """Dual-mode repository (PostgreSQL primary, SQLite fallback)."""

    def __init__(self, sqlite_path: Optional[str] = None, force_sqlite: bool = False):
        self.sqlite_path = os.path.abspath(sqlite_path or _DEFAULT_SQLITE_PATH)
        self.force_sqlite = force_sqlite
        self._schema_initialized_pg = False
        self._schema_initialized_sqlite = False

    def _pg_connect(self):
        if self.force_sqlite:
            raise psycopg2.OperationalError("SQLite mode forced")
        return psycopg2.connect(**settings.db_config, connect_timeout=2)

    def _use_pg(self) -> bool:
        if self.force_sqlite:
            return False
        try:
            conn = self._pg_connect()
            if not self._schema_initialized_pg:
                self._ensure_pg_schema(conn)
                self._schema_initialized_pg = True
            conn.close()
            return True
        except Exception as exc:
            logger.debug("PostgreSQL unavailable for publishing repo, using SQLite fallback: %s", exc)
            return False

    def _ensure_pg_schema(self, conn) -> None:
        migration_path = os.path.abspath(
            os.path.join(
                os.path.dirname(__file__),
                "..",
                "..",
                "..",
                "database",
                "migrations",
                "002_multi_platform_publishing.sql",
            )
        )
        if os.path.exists(migration_path):
            with open(migration_path, "r", encoding="utf-8") as f:
                sql = f.read()
            cur = conn.cursor()
            try:
                cur.execute(sql)
                conn.commit()
            finally:
                cur.close()

    def _sqlite_connect(self) -> sqlite3.Connection:
        os.makedirs(os.path.dirname(self.sqlite_path), exist_ok=True)
        conn = sqlite3.connect(self.sqlite_path)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        if not self._schema_initialized_sqlite:
            self._ensure_sqlite_schema(conn)
            self._schema_initialized_sqlite = True
        return conn

    def _ensure_sqlite_schema(self, conn: sqlite3.Connection) -> None:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS social_connections (
                id TEXT PRIMARY KEY,
                platform TEXT NOT NULL UNIQUE,
                status TEXT NOT NULL DEFAULT 'disconnected',
                api_access_status TEXT NOT NULL DEFAULT 'not_configured',
                access_token TEXT,
                refresh_token TEXT,
                token_expires_at TEXT,
                scopes TEXT,
                google_email TEXT,
                account_id TEXT,
                account_name TEXT,
                location_id TEXT,
                location_name TEXT,
                location_address TEXT,
                last_error TEXT,
                connected_at TEXT,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS published_posts (
                post_id TEXT PRIMARY KEY,
                poster_id TEXT,
                title TEXT,
                content TEXT NOT NULL,
                image_url TEXT,
                website_url TEXT,
                post_type TEXT NOT NULL DEFAULT 'STANDARD',
                cta_type TEXT NOT NULL DEFAULT 'LEARN_MORE',
                offer_details TEXT DEFAULT '{}',
                event_details TEXT DEFAULT '{}',
                platforms TEXT NOT NULL DEFAULT '[]',
                scheduled_at TEXT,
                timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
                overall_status TEXT NOT NULL DEFAULT 'draft',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS post_platform_statuses (
                id TEXT PRIMARY KEY,
                post_id TEXT NOT NULL REFERENCES published_posts(post_id) ON DELETE CASCADE,
                platform TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'draft',
                external_post_id TEXT,
                external_post_url TEXT,
                formatted_payload TEXT DEFAULT '{}',
                published_at TEXT,
                error_message TEXT,
                error_code TEXT,
                retry_count INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL,
                UNIQUE(post_id, platform)
            );
            """
        )
        conn.commit()

    # ------------------------------------------------------------------
    # Social Connections (OAuth tokens never returned to frontend callers)
    # ------------------------------------------------------------------
    def get_connection(self, platform: str) -> Optional[Dict[str, Any]]:
        if self._use_pg():
            conn = self._pg_connect()
            cur = conn.cursor()
            try:
                cur.execute(
                    """
                    SELECT id, platform, status, api_access_status, access_token, refresh_token,
                           token_expires_at, scopes, google_email, account_id, account_name,
                           location_id, location_name, location_address, last_error,
                           connected_at, updated_at
                    FROM social_connections WHERE platform = %s;
                    """,
                    (platform,),
                )
                row = cur.fetchone()
                if not row:
                    return None
                return {
                    "id": str(row[0]),
                    "platform": row[1],
                    "status": row[2],
                    "api_access_status": row[3],
                    "access_token": row[4],
                    "refresh_token": row[5],
                    "token_expires_at": _iso(row[6]),
                    "scopes": row[7],
                    "google_email": row[8],
                    "account_id": row[9],
                    "account_name": row[10],
                    "location_id": row[11],
                    "location_name": row[12],
                    "location_address": row[13],
                    "last_error": row[14],
                    "connected_at": _iso(row[15]),
                    "updated_at": _iso(row[16]),
                }
            finally:
                cur.close()
                conn.close()

        conn = self._sqlite_connect()
        try:
            row = conn.execute(
                "SELECT * FROM social_connections WHERE platform = ?", (platform,)
            ).fetchone()
            return dict(row) if row else None
        finally:
            conn.close()

    def upsert_connection(self, platform: str, data: Dict[str, Any]) -> Dict[str, Any]:
        existing = self.get_connection(platform) or {}
        now_iso = _iso(_utc_now())
        merged = {
            "id": existing.get("id") or str(uuid.uuid4()),
            "platform": platform,
            "status": data.get("status", existing.get("status", "disconnected")),
            "api_access_status": data.get(
                "api_access_status", existing.get("api_access_status", "not_configured")
            ),
            "access_token": data.get("access_token", existing.get("access_token")),
            "refresh_token": data.get("refresh_token") or existing.get("refresh_token"),
            "token_expires_at": data.get("token_expires_at", existing.get("token_expires_at")),
            "scopes": data.get("scopes", existing.get("scopes")),
            "google_email": data.get("google_email", existing.get("google_email")),
            "account_id": data.get("account_id", existing.get("account_id")),
            "account_name": data.get("account_name", existing.get("account_name")),
            "location_id": data.get("location_id", existing.get("location_id")),
            "location_name": data.get("location_name", existing.get("location_name")),
            "location_address": data.get("location_address", existing.get("location_address")),
            "last_error": data.get("last_error", existing.get("last_error")),
            "connected_at": data.get("connected_at", existing.get("connected_at")),
            "updated_at": now_iso,
        }

        if self._use_pg():
            conn = self._pg_connect()
            cur = conn.cursor()
            try:
                cur.execute(
                    """
                    INSERT INTO social_connections (
                        id, platform, status, api_access_status, access_token, refresh_token,
                        token_expires_at, scopes, google_email, account_id, account_name,
                        location_id, location_name, location_address, last_error,
                        connected_at, updated_at
                    ) VALUES (
                        %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW()
                    )
                    ON CONFLICT (platform) DO UPDATE SET
                        status = EXCLUDED.status,
                        api_access_status = EXCLUDED.api_access_status,
                        access_token = EXCLUDED.access_token,
                        refresh_token = COALESCE(EXCLUDED.refresh_token, social_connections.refresh_token),
                        token_expires_at = EXCLUDED.token_expires_at,
                        scopes = EXCLUDED.scopes,
                        google_email = EXCLUDED.google_email,
                        account_id = EXCLUDED.account_id,
                        account_name = EXCLUDED.account_name,
                        location_id = EXCLUDED.location_id,
                        location_name = EXCLUDED.location_name,
                        location_address = EXCLUDED.location_address,
                        last_error = EXCLUDED.last_error,
                        connected_at = COALESCE(EXCLUDED.connected_at, social_connections.connected_at),
                        updated_at = NOW();
                    """,
                    (
                        merged["id"],
                        merged["platform"],
                        merged["status"],
                        merged["api_access_status"],
                        merged["access_token"],
                        merged["refresh_token"],
                        _parse_dt(merged["token_expires_at"]),
                        merged["scopes"],
                        merged["google_email"],
                        merged["account_id"],
                        merged["account_name"],
                        merged["location_id"],
                        merged["location_name"],
                        merged["location_address"],
                        merged["last_error"],
                        _parse_dt(merged["connected_at"]),
                    ),
                )
                conn.commit()
            finally:
                cur.close()
                conn.close()
            return self.get_connection(platform) or merged

        conn = self._sqlite_connect()
        try:
            conn.execute(
                """
                INSERT INTO social_connections (
                    id, platform, status, api_access_status, access_token, refresh_token,
                    token_expires_at, scopes, google_email, account_id, account_name,
                    location_id, location_name, location_address, last_error,
                    connected_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(platform) DO UPDATE SET
                    status = excluded.status,
                    api_access_status = excluded.api_access_status,
                    access_token = excluded.access_token,
                    refresh_token = COALESCE(excluded.refresh_token, social_connections.refresh_token),
                    token_expires_at = excluded.token_expires_at,
                    scopes = excluded.scopes,
                    google_email = excluded.google_email,
                    account_id = excluded.account_id,
                    account_name = excluded.account_name,
                    location_id = excluded.location_id,
                    location_name = excluded.location_name,
                    location_address = excluded.location_address,
                    last_error = excluded.last_error,
                    connected_at = COALESCE(excluded.connected_at, social_connections.connected_at),
                    updated_at = excluded.updated_at;
                """,
                (
                    merged["id"],
                    merged["platform"],
                    merged["status"],
                    merged["api_access_status"],
                    merged["access_token"],
                    merged["refresh_token"],
                    _iso(_parse_dt(merged["token_expires_at"])),
                    merged["scopes"],
                    merged["google_email"],
                    merged["account_id"],
                    merged["account_name"],
                    merged["location_id"],
                    merged["location_name"],
                    merged["location_address"],
                    merged["last_error"],
                    _iso(_parse_dt(merged["connected_at"])),
                    merged["updated_at"],
                ),
            )
            conn.commit()
        finally:
            conn.close()
        return self.get_connection(platform) or merged

    def delete_connection(self, platform: str) -> None:
        if self._use_pg():
            conn = self._pg_connect()
            cur = conn.cursor()
            try:
                cur.execute("DELETE FROM social_connections WHERE platform = %s;", (platform,))
                conn.commit()
            finally:
                cur.close()
                conn.close()
            return

        conn = self._sqlite_connect()
        try:
            conn.execute("DELETE FROM social_connections WHERE platform = ?", (platform,))
            conn.commit()
        finally:
            conn.close()

    # ------------------------------------------------------------------
    # Multi-Platform Posts & Platform Statuses
    # ------------------------------------------------------------------
    def create_post(self, data: Dict[str, Any]) -> Dict[str, Any]:
        post_id = data.get("post_id") or str(uuid.uuid4())
        now_iso = _iso(_utc_now())
        platforms = data.get("platforms") or []
        initial_status = data.get("overall_status") or ("scheduled" if data.get("scheduled_at") else "draft")
        scheduled_dt = _parse_dt(data.get("scheduled_at"))

        if self._use_pg():
            conn = self._pg_connect()
            cur = conn.cursor()
            try:
                cur.execute(
                    """
                    INSERT INTO published_posts (
                        post_id, poster_id, title, content, image_url, website_url,
                        post_type, cta_type, offer_details, event_details,
                        platforms, scheduled_at, timezone, overall_status, created_at, updated_at
                    ) VALUES (
                        %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW(), NOW()
                    );
                    """,
                    (
                        post_id,
                        data.get("poster_id"),
                        data.get("title"),
                        data.get("content", ""),
                        data.get("image_url"),
                        data.get("website_url"),
                        data.get("post_type", "STANDARD"),
                        data.get("cta_type", "LEARN_MORE"),
                        Json(data.get("offer_details") or {}),
                        Json(data.get("event_details") or {}),
                        Json(platforms),
                        scheduled_dt,
                        data.get("timezone", "Asia/Kolkata"),
                        initial_status,
                    ),
                )
                for p in platforms:
                    cur.execute(
                        """
                        INSERT INTO post_platform_statuses (
                            id, post_id, platform, status, retry_count, updated_at
                        ) VALUES (%s, %s, %s, %s, 0, NOW())
                        ON CONFLICT (post_id, platform) DO NOTHING;
                        """,
                        (str(uuid.uuid4()), post_id, p, initial_status),
                    )
                conn.commit()
            finally:
                cur.close()
                conn.close()
            return self.get_post(post_id)  # type: ignore

        conn = self._sqlite_connect()
        try:
            conn.execute(
                """
                INSERT INTO published_posts (
                    post_id, poster_id, title, content, image_url, website_url,
                    post_type, cta_type, offer_details, event_details,
                    platforms, scheduled_at, timezone, overall_status, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
                """,
                (
                    post_id,
                    data.get("poster_id"),
                    data.get("title"),
                    data.get("content", ""),
                    data.get("image_url"),
                    data.get("website_url"),
                    data.get("post_type", "STANDARD"),
                    data.get("cta_type", "LEARN_MORE"),
                    json.dumps(data.get("offer_details") or {}),
                    json.dumps(data.get("event_details") or {}),
                    json.dumps(platforms),
                    _iso(scheduled_dt),
                    data.get("timezone", "Asia/Kolkata"),
                    initial_status,
                    now_iso,
                    now_iso,
                ),
            )
            for p in platforms:
                conn.execute(
                    """
                    INSERT OR IGNORE INTO post_platform_statuses (
                        id, post_id, platform, status, retry_count, updated_at
                    ) VALUES (?, ?, ?, ?, 0, ?);
                    """,
                    (str(uuid.uuid4()), post_id, p, initial_status, now_iso),
                )
            conn.commit()
        finally:
            conn.close()
        return self.get_post(post_id)  # type: ignore

    def get_post(self, post_id: str) -> Optional[Dict[str, Any]]:
        if self._use_pg():
            conn = self._pg_connect()
            cur = conn.cursor()
            try:
                cur.execute(
                    """
                    SELECT post_id, poster_id, title, content, image_url, website_url,
                           post_type, cta_type, offer_details, event_details,
                           platforms, scheduled_at, timezone, overall_status, created_at, updated_at
                    FROM published_posts WHERE post_id = %s;
                    """,
                    (post_id,),
                )
                row = cur.fetchone()
                if not row:
                    return None
                post = {
                    "post_id": str(row[0]),
                    "poster_id": str(row[1]) if row[1] else None,
                    "title": row[2],
                    "content": row[3],
                    "image_url": row[4],
                    "website_url": row[5],
                    "post_type": row[6],
                    "cta_type": row[7],
                    "offer_details": row[8] or {},
                    "event_details": row[9] or {},
                    "platforms": row[10] or [],
                    "scheduled_at": _iso(row[11]),
                    "timezone": row[12],
                    "overall_status": row[13],
                    "created_at": _iso(row[14]),
                    "updated_at": _iso(row[15]),
                    "platform_statuses": {},
                }
                cur.execute(
                    """
                    SELECT platform, status, external_post_id, external_post_url,
                           formatted_payload, published_at, error_message, error_code,
                           retry_count, updated_at
                    FROM post_platform_statuses WHERE post_id = %s;
                    """,
                    (post_id,),
                )
                for sr in cur.fetchall():
                    post["platform_statuses"][sr[0]] = {
                        "platform": sr[0],
                        "status": sr[1],
                        "external_post_id": sr[2],
                        "external_post_url": sr[3],
                        "formatted_payload": sr[4] or {},
                        "published_at": _iso(sr[5]),
                        "error_message": sr[6],
                        "error_code": sr[7],
                        "retry_count": sr[8],
                        "updated_at": _iso(sr[9]),
                    }
                return post
            finally:
                cur.close()
                conn.close()

        conn = self._sqlite_connect()
        try:
            row = conn.execute(
                "SELECT * FROM published_posts WHERE post_id = ?", (post_id,)
            ).fetchone()
            if not row:
                return None
            post = dict(row)
            post["offer_details"] = json.loads(post.get("offer_details") or "{}")
            post["event_details"] = json.loads(post.get("event_details") or "{}")
            post["platforms"] = json.loads(post.get("platforms") or "[]")
            post["platform_statuses"] = {}
            srows = conn.execute(
                "SELECT * FROM post_platform_statuses WHERE post_id = ?", (post_id,)
            ).fetchall()
            for sr in srows:
                sd = dict(sr)
                sd["formatted_payload"] = json.loads(sd.get("formatted_payload") or "{}")
                post["platform_statuses"][sd["platform"]] = sd
            return post
        finally:
            conn.close()

    def list_posts(self, limit: int = 50) -> List[Dict[str, Any]]:
        if self._use_pg():
            conn = self._pg_connect()
            cur = conn.cursor()
            try:
                cur.execute(
                    "SELECT post_id FROM published_posts ORDER BY created_at DESC LIMIT %s;",
                    (limit,),
                )
                ids = [str(r[0]) for r in cur.fetchall()]
            finally:
                cur.close()
                conn.close()
            return [p for pid in ids if (p := self.get_post(pid)) is not None]

        conn = self._sqlite_connect()
        try:
            rows = conn.execute(
                "SELECT post_id FROM published_posts ORDER BY created_at DESC LIMIT ?",
                (limit,),
            ).fetchall()
            ids = [r["post_id"] for r in rows]
        finally:
            conn.close()
        return [p for pid in ids if (p := self.get_post(pid)) is not None]

    def update_post_overall_status(self, post_id: str, overall_status: str) -> None:
        if self._use_pg():
            conn = self._pg_connect()
            cur = conn.cursor()
            try:
                cur.execute(
                    "UPDATE published_posts SET overall_status = %s, updated_at = NOW() WHERE post_id = %s;",
                    (overall_status, post_id),
                )
                conn.commit()
            finally:
                cur.close()
                conn.close()
            return

        conn = self._sqlite_connect()
        try:
            conn.execute(
                "UPDATE published_posts SET overall_status = ?, updated_at = ? WHERE post_id = ?",
                (overall_status, _iso(_utc_now()), post_id),
            )
            conn.commit()
        finally:
            conn.close()

    def upsert_platform_status(
        self,
        post_id: str,
        platform: str,
        *,
        status: str,
        external_post_id: Optional[str] = None,
        external_post_url: Optional[str] = None,
        formatted_payload: Optional[Dict[str, Any]] = None,
        published_at: Optional[datetime] = None,
        error_message: Optional[str] = None,
        error_code: Optional[str] = None,
        increment_retry: bool = False,
    ) -> None:
        now_iso = _iso(_utc_now())
        if self._use_pg():
            conn = self._pg_connect()
            cur = conn.cursor()
            try:
                retry_expr = (
                    "post_platform_statuses.retry_count + 1"
                    if increment_retry
                    else "post_platform_statuses.retry_count"
                )
                cur.execute(
                    f"""
                    INSERT INTO post_platform_statuses (
                        id, post_id, platform, status, external_post_id, external_post_url,
                        formatted_payload, published_at, error_message, error_code, retry_count, updated_at
                    ) VALUES (
                        %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW()
                    )
                    ON CONFLICT (post_id, platform) DO UPDATE SET
                        status = EXCLUDED.status,
                        external_post_id = COALESCE(EXCLUDED.external_post_id, post_platform_statuses.external_post_id),
                        external_post_url = COALESCE(EXCLUDED.external_post_url, post_platform_statuses.external_post_url),
                        formatted_payload = COALESCE(EXCLUDED.formatted_payload, post_platform_statuses.formatted_payload),
                        published_at = COALESCE(EXCLUDED.published_at, post_platform_statuses.published_at),
                        error_message = EXCLUDED.error_message,
                        error_code = EXCLUDED.error_code,
                        retry_count = {retry_expr},
                        updated_at = NOW();
                    """,
                    (
                        str(uuid.uuid4()),
                        post_id,
                        platform,
                        status,
                        external_post_id,
                        external_post_url,
                        Json(formatted_payload) if formatted_payload is not None else None,
                        published_at,
                        error_message,
                        error_code,
                        1 if increment_retry else 0,
                    ),
                )
                conn.commit()
            finally:
                cur.close()
                conn.close()
            return

        conn = self._sqlite_connect()
        try:
            existing = conn.execute(
                "SELECT retry_count FROM post_platform_statuses WHERE post_id = ? AND platform = ?",
                (post_id, platform),
            ).fetchone()
            next_retry = (existing["retry_count"] if existing else 0) + (1 if increment_retry else 0)
            conn.execute(
                """
                INSERT INTO post_platform_statuses (
                    id, post_id, platform, status, external_post_id, external_post_url,
                    formatted_payload, published_at, error_message, error_code, retry_count, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(post_id, platform) DO UPDATE SET
                    status = excluded.status,
                    external_post_id = COALESCE(excluded.external_post_id, post_platform_statuses.external_post_id),
                    external_post_url = COALESCE(excluded.external_post_url, post_platform_statuses.external_post_url),
                    formatted_payload = COALESCE(excluded.formatted_payload, post_platform_statuses.formatted_payload),
                    published_at = COALESCE(excluded.published_at, post_platform_statuses.published_at),
                    error_message = excluded.error_message,
                    error_code = excluded.error_code,
                    retry_count = excluded.retry_count,
                    updated_at = excluded.updated_at;
                """,
                (
                    str(uuid.uuid4()),
                    post_id,
                    platform,
                    status,
                    external_post_id,
                    external_post_url,
                    json.dumps(formatted_payload) if formatted_payload is not None else None,
                    _iso(published_at),
                    error_message,
                    error_code,
                    next_retry,
                    now_iso,
                ),
            )
            conn.commit()
        finally:
            conn.close()

    def claim_due_scheduled_posts(self, now_utc: Optional[datetime] = None) -> List[Dict[str, Any]]:
        """Atomically claims scheduled posts whose scheduled_at <= now_utc to prevent duplicate runs."""
        now_dt = now_utc or _utc_now()
        if self._use_pg():
            conn = self._pg_connect()
            cur = conn.cursor()
            try:
                cur.execute(
                    """
                    UPDATE published_posts
                    SET overall_status = 'publishing', updated_at = NOW()
                    WHERE post_id IN (
                        SELECT post_id FROM published_posts
                        WHERE overall_status = 'scheduled' AND scheduled_at <= %s
                        FOR UPDATE SKIP LOCKED
                    )
                    RETURNING post_id;
                    """,
                    (now_dt,),
                )
                claimed_ids = [str(r[0]) for r in cur.fetchall()]
                conn.commit()
            finally:
                cur.close()
                conn.close()
            return [p for pid in claimed_ids if (p := self.get_post(pid)) is not None]

        conn = self._sqlite_connect()
        claimed_ids: List[str] = []
        try:
            rows = conn.execute(
                "SELECT post_id, scheduled_at FROM published_posts WHERE overall_status = 'scheduled'"
            ).fetchall()
            due_ids = []
            for r in rows:
                sdt = _parse_dt(r["scheduled_at"])
                if sdt and sdt <= now_dt:
                    due_ids.append(r["post_id"])
            for pid in due_ids:
                cur = conn.execute(
                    "UPDATE published_posts SET overall_status = 'publishing', updated_at = ? WHERE post_id = ? AND overall_status = 'scheduled'",
                    (_iso(now_dt), pid),
                )
                if cur.rowcount == 1:
                    claimed_ids.append(pid)
            conn.commit()
        finally:
            conn.close()
        return [p for pid in claimed_ids if (p := self.get_post(pid)) is not None]


publishing_repo = PublishingRepository()
