"""
Durable backend-managed background worker for Excel bulk generation batches.

Processes pending BulkBatchItem rows in PostgreSQL so generation continues
even if the user navigates between frontend routes or refreshes the browser.
"""

import logging
import threading
import time
from datetime import datetime, timezone
from typing import Dict
from uuid import UUID

from sqlalchemy import select

from backend.app.db.session import SessionLocal
from backend.app.models.content_v2 import BulkBatchItem, BulkGenerationBatch
from backend.app.repositories import content_v2_repo
from backend.app.schemas.content_v2 import ContentVersionPayload, GeneratedContentCreate
from backend.app.services.groq.groq_service import backend_groq_service

logger = logging.getLogger("postcraft.bulk_worker")

_ACTIVE_WORKERS: Dict[str, threading.Thread] = {}
_CANCEL_EVENTS: Dict[str, threading.Event] = {}
_WORKER_LOCK = threading.Lock()


def is_worker_alive(batch_id: UUID) -> bool:
    key = str(batch_id)
    with _WORKER_LOCK:
        t = _ACTIVE_WORKERS.get(key)
        return bool(t and t.is_alive())


def request_stop_batch(batch_id: UUID) -> bool:
    """Signal a running batch worker to stop cooperatively after its current item."""
    key = str(batch_id)
    with _WORKER_LOCK:
        ev = _CANCEL_EVENTS.get(key)
        if ev is None:
            ev = threading.Event()
            _CANCEL_EVENTS[key] = ev
        ev.set()
        t = _ACTIVE_WORKERS.get(key)
        return bool(t and t.is_alive())


def clear_stop_batch(batch_id: UUID) -> None:
    key = str(batch_id)
    with _WORKER_LOCK:
        ev = _CANCEL_EVENTS.get(key)
        if ev is not None:
            ev.clear()


def _is_stop_requested(batch_id: UUID) -> bool:
    key = str(batch_id)
    with _WORKER_LOCK:
        ev = _CANCEL_EVENTS.get(key)
        return bool(ev and ev.is_set())


def _recompute_batch_counts(db, batch_id: UUID) -> None:
    batch = db.get(BulkGenerationBatch, batch_id)
    if not batch:
        return
    items = db.execute(
        select(BulkBatchItem).where(BulkBatchItem.batch_id == batch_id)
    ).scalars().all()
    completed = sum(1 for i in items if i.status == "completed")
    failed = sum(1 for i in items if i.status == "failed")
    pending_or_proc = sum(1 for i in items if i.status in ("pending", "processing"))

    batch.completed_rows = completed
    batch.failed_rows = failed
    batch.updated_at = datetime.now(timezone.utc)
    if pending_or_proc == 0:
        if failed == 0:
            batch.status = "completed"
        elif completed == 0:
            batch.status = "failed"
        else:
            batch.status = "partial"
        batch.completed_at = datetime.now(timezone.utc)
    elif _is_stop_requested(batch_id) or batch.status in ("stopping", "stopped"):
        batch.status = "stopped" if not any(i.status == "processing" for i in items) else "stopping"
    else:
        batch.status = "running"
    db.commit()


def _process_batch_loop(batch_id: UUID) -> None:
    key = str(batch_id)
    try:
        while True:
            db = SessionLocal()
            try:
                batch = db.get(BulkGenerationBatch, batch_id)
                if not batch or not batch.is_active:
                    break
                if _is_stop_requested(batch_id) or batch.status in ("stopping", "stopped"):
                    if batch.status != "stopped":
                        batch.status = "stopped"
                        batch.updated_at = datetime.now(timezone.utc)
                        db.commit()
                    break

                # Recover orphaned 'processing' rows only when no item is actively running
                item = db.execute(
                    select(BulkBatchItem)
                    .where(
                        BulkBatchItem.batch_id == batch_id,
                        BulkBatchItem.status == "pending",
                    )
                    .order_by(BulkBatchItem.row_number.asc())
                    .limit(1)
                ).scalar_one_or_none()

                if not item:
                    _recompute_batch_counts(db, batch_id)
                    break

                # Never regenerate already completed rows
                if item.content_id is not None:
                    item.status = "completed"
                    item.updated_at = datetime.now(timezone.utc)
                    db.commit()
                    _recompute_batch_counts(db, batch_id)
                    continue

                item.status = "processing"
                item.attempts += 1
                item.updated_at = datetime.now(timezone.utc)
                db.commit()

                brand_ctx = dict(batch.brand_context or {})
                keyword_input = item.normalized_keyword or item.original_keyword or item.keyword_cluster or ""
                constraints = {
                    "keyword_context": {
                        "keyword_id": item.keyword_id,
                        "original_keyword": item.original_keyword,
                        "normalized_keyword": item.normalized_keyword or "",
                        "keyword_cluster": item.keyword_cluster or "",
                        "primary_intent": item.primary_intent or "",
                        "secondary_intent": item.secondary_intent or "",
                        "platform": item.platform,
                    }
                }
                item_id = item.item_id
                platform = item.platform
                format_id = item.format_id
                keyword_id = item.keyword_id
                attempt_num = item.attempts
            finally:
                db.close()

            # Run Groq generation outside the DB session transaction
            try:
                res = backend_groq_service.generate(
                    topic=keyword_input,
                    category=None,
                    brand=brand_ctx,
                    is_headline=False,
                    user_constraints=constraints,
                    selection_mode="auto",
                    manual_template_id=None,
                    log_context={
                        "batch_id": str(batch_id),
                        "keyword_id": keyword_id,
                        "attempt_number": attempt_num,
                    },
                )
                if not res or not res.success or not res.data:
                    raise RuntimeError(getattr(res, "error", None) or "Groq generation failed")

                d = res.data
                category = d.get("detected_category") or d.get("category") or "services"
                valid_templates = {
                    "hiring-master-1080",
                    "services-fixed-1080",
                    "signature-orange-1080",
                    "festival-universal-1080",
                }
                tpl = d.get("selected_template_id")
                if tpl not in valid_templates:
                    tpl = (
                        "hiring-master-1080"
                        if category == "hiring"
                        else ("festival-universal-1080" if category == "festival" else "signature-orange-1080")
                    )
                if category == "hiring":
                    tpl = "hiring-master-1080"
                elif tpl == "hiring-master-1080":
                    tpl = "signature-orange-1080"

                points = d.get("points") or d.get("keyPoints") or []
                if isinstance(points, str):
                    points = [points]

                db2 = SessionLocal()
                try:
                    content_payload = GeneratedContentCreate(
                        source_mode="excel_bulk",
                        batch_id=batch_id,
                        keyword_id=keyword_id,
                        topic=keyword_input,
                        category=category,
                        template_id=tpl,
                        platform=platform,
                        format_id=format_id,
                        initial_version=ContentVersionPayload(
                            origin="ai_generated",
                            model_used=res.model_used or d.get("model_used"),
                            headline=d.get("headline") or keyword_input,
                            subheadline=d.get("subheadline") or d.get("sectionHeading") or "",
                            description=d.get("description") or "",
                            bullet_points=list(points),
                            cta=d.get("cta") or "",
                            secondary_message=d.get("secondaryMessage") or d.get("keyMessage") or "",
                            linkedin_caption=d.get("caption") or "",
                            hashtags=list(d.get("hashtags") or []),
                            raw_payload=dict(d),
                            change_summary="Bulk background generation (v1)",
                        ),
                    )
                    created = content_v2_repo.create_content(db2, content_payload)

                    item_row = db2.get(BulkBatchItem, item_id)
                    if item_row:
                        item_row.content_id = created.content_id
                        item_row.status = "completed"
                        item_row.publishing_status = "generated"
                        item_row.error_message = None
                        item_row.updated_at = datetime.now(timezone.utc)
                        db2.commit()
                    _recompute_batch_counts(db2, batch_id)
                finally:
                    db2.close()

            except Exception as exc:
                logger.warning("Bulk item %s failed: %s", item_id, exc)
                db_err = SessionLocal()
                try:
                    item_row = db_err.get(BulkBatchItem, item_id)
                    if item_row:
                        item_row.status = "failed"
                        item_row.error_message = str(exc)[:500]
                        item_row.updated_at = datetime.now(timezone.utc)
                        db_err.commit()
                    _recompute_batch_counts(db_err, batch_id)
                finally:
                    db_err.close()

            if _is_stop_requested(batch_id):
                db_stop = SessionLocal()
                try:
                    b_stop = db_stop.get(BulkGenerationBatch, batch_id)
                    if b_stop and b_stop.status in ("running", "stopping"):
                        b_stop.status = "stopped"
                        b_stop.updated_at = datetime.now(timezone.utc)
                        db_stop.commit()
                finally:
                    db_stop.close()
                break

            time.sleep(0.8)
    finally:
        with _WORKER_LOCK:
            _ACTIVE_WORKERS.pop(key, None)


def start_batch_worker(batch_id: UUID) -> bool:
    """Start a background worker thread for batch_id if not already running."""
    key = str(batch_id)
    with _WORKER_LOCK:
        existing = _ACTIVE_WORKERS.get(key)
        if existing and existing.is_alive():
            return False
        ev = _CANCEL_EVENTS.get(key)
        if ev is not None:
            ev.clear()
        # Recover any orphaned 'processing' items from an interrupted process
        db = SessionLocal()
        try:
            batch = db.get(BulkGenerationBatch, batch_id)
            if not batch or not batch.is_active or batch.status in ("stopped", "stopping"):
                return False
            orphans = db.execute(
                select(BulkBatchItem).where(
                    BulkBatchItem.batch_id == batch_id,
                    BulkBatchItem.status == "processing",
                )
            ).scalars().all()
            if orphans:
                for o in orphans:
                    o.status = "pending"
                db.commit()
        finally:
            db.close()

        t = threading.Thread(
            target=_process_batch_loop,
            args=(batch_id,),
            name=f"bulk-worker-{key[:8]}",
            daemon=True,
        )
        _ACTIVE_WORKERS[key] = t
        t.start()
        return True


def resume_active_batches_on_startup() -> None:
    """On backend startup, resume any active 'running' batches interrupted by a restart."""
    db = SessionLocal()
    try:
        batches = db.execute(
            select(BulkGenerationBatch).where(
                BulkGenerationBatch.is_active.is_(True),
                BulkGenerationBatch.status.in_(("running", "queued")),
            )
        ).scalars().all()
        batch_ids = [b.batch_id for b in batches]
    finally:
        db.close()

    for bid in batch_ids:
        start_batch_worker(bid)
