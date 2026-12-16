from datetime import datetime, timezone
from typing import List, Optional
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from backend.app.models.content_v2 import (
    BulkBatchItem,
    BulkGenerationBatch,
    ContentReview,
    ContentVersion,
    GeneratedContent,
    PosterV2,
    WorkspaceSetting,
)
from backend.app.schemas.content_v2 import (
    BulkBatchCreate,
    BulkBatchDetailResponse,
    BulkBatchItemResponse,
    BulkBatchStartRequest,
    BulkBatchUpdate,
    ContentReviewCreate,
    ContentVersionPayload,
    GeneratedContentCreate,
    PosterV2Create,
)


def create_batch(db: Session, payload: BulkBatchCreate) -> BulkGenerationBatch:
    batch = BulkGenerationBatch(
        source_filename=payload.source_filename,
        sheet_name=payload.sheet_name,
        total_rows=payload.total_rows,
        status="running" if payload.total_rows > 0 else "pending",
    )
    db.add(batch)
    db.commit()
    db.refresh(batch)
    return batch


def update_batch(db: Session, batch_id: UUID, payload: BulkBatchUpdate) -> BulkGenerationBatch:
    batch = db.execute(
        select(BulkGenerationBatch)
        .where(BulkGenerationBatch.batch_id == batch_id)
        .with_for_update()
    ).scalar_one_or_none()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    if payload.completed_rows is not None:
        batch.completed_rows = payload.completed_rows
    if payload.failed_rows is not None:
        batch.failed_rows = payload.failed_rows
    if payload.status is not None:
        batch.status = payload.status
        if payload.status in ("completed", "partial", "failed"):
            batch.completed_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(batch)
    return batch


def get_batch(db: Session, batch_id: UUID) -> BulkGenerationBatch:
    batch = db.get(BulkGenerationBatch, batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return batch


def create_content(db: Session, payload: GeneratedContentCreate) -> GeneratedContent:
    if payload.batch_id is not None:
        batch = db.get(BulkGenerationBatch, payload.batch_id)
        if not batch:
            raise HTTPException(status_code=404, detail="Referenced batch_id not found")

    content = GeneratedContent(
        source_mode=payload.source_mode,
        batch_id=payload.batch_id,
        keyword_id=payload.keyword_id,
        topic=payload.topic,
        category=payload.category,
        template_id=payload.template_id,
        platform=payload.platform,
        format_id=payload.format_id,
        review_status="draft",
        current_version_number=1,
        is_archived=False,
    )
    db.add(content)
    db.flush()

    v1_in = payload.initial_version
    version = ContentVersion(
        content_id=content.content_id,
        version_number=1,
        origin=v1_in.origin,
        model_used=v1_in.model_used,
        headline=v1_in.headline,
        subheadline=v1_in.subheadline,
        description=v1_in.description,
        bullet_points=list(v1_in.bullet_points),
        cta=v1_in.cta,
        secondary_message=v1_in.secondary_message,
        linkedin_caption=v1_in.linkedin_caption,
        hashtags=list(v1_in.hashtags),
        raw_payload=dict(v1_in.raw_payload),
        change_summary=v1_in.change_summary or "Initial version",
        created_by=v1_in.created_by,
    )
    db.add(version)
    db.commit()
    return get_content_detail(db, content.content_id)


def list_contents(
    db: Session,
    category: Optional[str] = None,
    review_status: Optional[str] = None,
    batch_id: Optional[UUID] = None,
    include_archived: bool = False,
    search: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
) -> List[GeneratedContent]:
    stmt = select(GeneratedContent)
    if not include_archived:
        stmt = stmt.where(GeneratedContent.is_archived.is_(False))
    if category:
        stmt = stmt.where(GeneratedContent.category == category)
    if review_status:
        stmt = stmt.where(GeneratedContent.review_status == review_status)
    if batch_id:
        stmt = stmt.where(GeneratedContent.batch_id == batch_id)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                GeneratedContent.topic.ilike(pattern),
                GeneratedContent.keyword_id.ilike(pattern),
            )
        )
    stmt = stmt.order_by(GeneratedContent.created_at.desc()).limit(limit).offset(offset)
    return list(db.execute(stmt).scalars().all())


def get_content_detail(db: Session, content_id: UUID) -> GeneratedContent:
    stmt = (
        select(GeneratedContent)
        .where(GeneratedContent.content_id == content_id)
        .options(
            selectinload(GeneratedContent.versions),
            selectinload(GeneratedContent.reviews),
            selectinload(GeneratedContent.posters),
        )
    )
    content = db.execute(stmt).scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Generated content not found")
    return content


def add_version(db: Session, content_id: UUID, payload: ContentVersionPayload) -> ContentVersion:
    content = db.execute(
        select(GeneratedContent)
        .where(GeneratedContent.content_id == content_id)
        .with_for_update()
    ).scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Generated content not found")

    next_num = content.current_version_number + 1
    version = ContentVersion(
        content_id=content.content_id,
        version_number=next_num,
        origin=payload.origin if payload.origin != "restored" else "user_edited",
        model_used=payload.model_used,
        headline=payload.headline,
        subheadline=payload.subheadline,
        description=payload.description,
        bullet_points=list(payload.bullet_points),
        cta=payload.cta,
        secondary_message=payload.secondary_message,
        linkedin_caption=payload.linkedin_caption,
        hashtags=list(payload.hashtags),
        raw_payload=dict(payload.raw_payload),
        change_summary=payload.change_summary or f"Edited version {next_num}",
        created_by=payload.created_by,
    )
    content.current_version_number = next_num
    content.updated_at = datetime.now(timezone.utc)
    db.add(version)
    db.commit()
    db.refresh(version)
    return version


def restore_version(
    db: Session,
    content_id: UUID,
    version_number: int,
    created_by: Optional[str] = None,
) -> ContentVersion:
    content = db.execute(
        select(GeneratedContent)
        .where(GeneratedContent.content_id == content_id)
        .with_for_update()
    ).scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Generated content not found")

    source_version = db.execute(
        select(ContentVersion).where(
            ContentVersion.content_id == content_id,
            ContentVersion.version_number == version_number,
        )
    ).scalar_one_or_none()
    if not source_version:
        raise HTTPException(status_code=404, detail=f"Version {version_number} not found")

    next_num = content.current_version_number + 1
    restored = ContentVersion(
        content_id=content.content_id,
        version_number=next_num,
        origin="restored",
        restored_from_version_id=source_version.version_id,
        model_used=source_version.model_used,
        headline=source_version.headline,
        subheadline=source_version.subheadline,
        description=source_version.description,
        bullet_points=list(source_version.bullet_points or []),
        cta=source_version.cta,
        secondary_message=source_version.secondary_message,
        linkedin_caption=source_version.linkedin_caption,
        hashtags=list(source_version.hashtags or []),
        raw_payload=dict(source_version.raw_payload or {}),
        change_summary=f"Restored from version {version_number}",
        created_by=created_by,
    )
    content.current_version_number = next_num
    content.updated_at = datetime.now(timezone.utc)
    db.add(restored)
    db.commit()
    db.refresh(restored)
    return restored


def add_review(db: Session, content_id: UUID, payload: ContentReviewCreate) -> ContentReview:
    content = db.execute(
        select(GeneratedContent)
        .where(GeneratedContent.content_id == content_id)
        .with_for_update()
    ).scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Generated content not found")

    if payload.version_id is not None:
        target_version = db.execute(
            select(ContentVersion).where(
                ContentVersion.version_id == payload.version_id,
                ContentVersion.content_id == content_id,
            )
        ).scalar_one_or_none()
    else:
        target_version = db.execute(
            select(ContentVersion).where(
                ContentVersion.content_id == content_id,
                ContentVersion.version_number == content.current_version_number,
            )
        ).scalar_one_or_none()

    if not target_version:
        raise HTTPException(status_code=404, detail="Target content version not found for this content")

    review = ContentReview(
        content_id=content.content_id,
        version_id=target_version.version_id,
        from_status=content.review_status,
        to_status=payload.to_status,
        reviewer_name=payload.reviewer_name,
        feedback=payload.feedback,
    )
    content.review_status = payload.to_status
    content.updated_at = datetime.now(timezone.utc)
    db.add(review)
    db.commit()
    db.refresh(review)
    return review


def set_archived(db: Session, content_id: UUID, archived: bool = True) -> GeneratedContent:
    content = db.execute(
        select(GeneratedContent)
        .where(GeneratedContent.content_id == content_id)
        .with_for_update()
    ).scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Generated content not found")

    content.is_archived = archived
    content.updated_at = datetime.now(timezone.utc)
    db.commit()
    return get_content_detail(db, content.content_id)


def create_poster_metadata(db: Session, payload: PosterV2Create) -> PosterV2:
    import base64
    import os
    import uuid as _uuid
    from backend.app.config.settings import settings

    content = db.get(GeneratedContent, payload.content_id)
    if not content:
        raise HTTPException(status_code=404, detail="Referenced content_id not found")

    version_id = payload.version_id
    if version_id is not None:
        ver = db.execute(
            select(ContentVersion).where(
                ContentVersion.version_id == version_id,
                ContentVersion.content_id == payload.content_id,
            )
        ).scalar_one_or_none()
        if not ver:
            raise HTTPException(status_code=404, detail="Referenced version_id does not belong to content_id")
    else:
        latest = db.execute(
            select(ContentVersion).where(
                ContentVersion.content_id == payload.content_id,
                ContentVersion.version_number == content.current_version_number,
            )
        ).scalar_one_or_none()
        version_id = latest.version_id if latest else None

    # Prevent duplicate poster rows on repeated Save clicks for the same (content_id, version_id, dimensions)
    existing = db.execute(
        select(PosterV2).where(
            PosterV2.content_id == payload.content_id,
            PosterV2.version_id == version_id,
            PosterV2.dimensions_width == payload.dimensions_width,
            PosterV2.dimensions_height == payload.dimensions_height,
        )
    ).scalars().first()
    if existing:
        return existing

    resolved_path = (payload.output_path or "").strip()
    if not resolved_path and payload.data_url and "base64," in payload.data_url:
        os.makedirs(settings.OUTPUT_DIR, exist_ok=True)
        filename = f"canvas_export_{_uuid.uuid4().hex[:10]}.png"
        file_path = os.path.join(settings.OUTPUT_DIR, filename)
        b64_data = payload.data_url.split("base64,", 1)[1]
        with open(file_path, "wb") as f_out:
            f_out.write(base64.b64decode(b64_data))
        resolved_path = f"/output_posters/{filename}"

    if not resolved_path:
        raise HTTPException(status_code=400, detail="Either output_path or data_url must be provided")

    poster = PosterV2(
        content_id=payload.content_id,
        version_id=version_id,
        render_engine=payload.render_engine,
        output_format=payload.output_format,
        output_path=resolved_path,
        dimensions_width=payload.dimensions_width,
        dimensions_height=payload.dimensions_height,
    )
    db.add(poster)
    db.commit()
    db.refresh(poster)

    # Link bulk batch item if this content belongs to a persistent batch
    linked_items = db.execute(
        select(BulkBatchItem).where(BulkBatchItem.content_id == payload.content_id)
    ).scalars().all()
    if linked_items:
        for item in linked_items:
            item.poster_id = poster.poster_id
            if item.publishing_status in ("generated", "ready"):
                item.publishing_status = "saved"
        db.commit()

    return poster


def list_posters_v2(
    db: Session,
    content_id: Optional[UUID] = None,
    platform: Optional[str] = None,
    batch_id: Optional[UUID] = None,
    publishing_status: Optional[str] = None,
    source_mode: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
) -> List[dict]:
    stmt = (
        select(PosterV2)
        .join(PosterV2.content)
        .options(
            selectinload(PosterV2.content).selectinload(GeneratedContent.versions),
        )
        .where(
            PosterV2.content_id.is_not(None),
            GeneratedContent.is_archived.is_(False),
        )
    )
    if content_id:
        stmt = stmt.where(PosterV2.content_id == content_id)
    if source_mode:
        stmt = stmt.where(GeneratedContent.source_mode == source_mode)
    stmt = stmt.order_by(PosterV2.rendered_at.desc()).limit(limit).offset(offset)
    posters = list(db.execute(stmt).scalars().all())

    content_ids = [p.content_id for p in posters if p.content_id]
    batch_items_by_cid = {}
    if content_ids:
        b_items = db.execute(
            select(BulkBatchItem).where(BulkBatchItem.content_id.in_(content_ids))
        ).scalars().all()
        for bi in b_items:
            batch_items_by_cid[bi.content_id] = bi

    results: List[dict] = []
    for p in posters:
        c = p.content
        ver = None
        if c and c.versions:
            if p.version_id:
                ver = next((v for v in c.versions if v.version_id == p.version_id), None)
            if not ver:
                ver = next((v for v in c.versions if v.version_number == c.current_version_number), c.versions[-1])
        bi = batch_items_by_cid.get(p.content_id) if p.content_id else None

        eff_platform = (bi.platform if bi else None) or (c.platform if c else None)
        eff_batch_id = (bi.batch_id if bi else None) or (c.batch_id if c else None)
        eff_pub_status = bi.publishing_status if bi else "saved"

        if platform and (eff_platform or "").lower() != platform.lower():
            continue
        if batch_id and eff_batch_id != batch_id:
            continue
        if publishing_status and eff_pub_status.lower() != publishing_status.lower():
            continue

        raw_out = p.output_path or ""
        norm_out = (
            "/output_posters/" + raw_out.split("output_posters/", 1)[1].lstrip("/")
            if raw_out and "output_posters/" in raw_out and not raw_out.startswith("/output_posters/")
            else p.output_path
        )
        results.append({
            "poster_id": p.poster_id,
            "poster_content_id": p.poster_content_id,
            "content_id": p.content_id,
            "version_id": p.version_id,
            "render_engine": p.render_engine,
            "output_format": p.output_format,
            "output_path": norm_out,
            "dimensions_width": p.dimensions_width,
            "dimensions_height": p.dimensions_height,
            "rendered_at": p.rendered_at,
            "source_mode": c.source_mode if c else None,
            "keyword_id": (bi.keyword_id if bi else None) or (c.keyword_id if c else None),
            "original_keyword": (bi.original_keyword if bi else None) or (c.topic if c else None),
            "batch_id": eff_batch_id,
            "category": c.category if c else None,
            "template_id": c.template_id if c else None,
            "platform": eff_platform,
            "format_id": c.format_id if c else None,
            "headline": ver.headline if ver else (c.topic if c else None),
            "subheadline": ver.subheadline if ver else None,
            "description": ver.description if ver else None,
            "points": list(ver.bullet_points or []) if ver else [],
            "cta": ver.cta if ver else None,
            "secondary_message": ver.secondary_message if ver else None,
            "linkedin_caption": ver.linkedin_caption if ver else None,
            "hashtags": list(ver.hashtags or []) if ver else [],
            "raw_payload": dict(ver.raw_payload or {}) if ver else {},
            "review_status": c.review_status if c else None,
            "publishing_status": eff_pub_status,
            "external_post_id": bi.external_post_id if bi else None,
            "external_post_url": bi.external_post_url if bi else None,
        })
    return results


def _serialize_batch_detail(db: Session, batch: BulkGenerationBatch) -> BulkBatchDetailResponse:
    items = db.execute(
        select(BulkBatchItem)
        .options(
            selectinload(BulkBatchItem.content).selectinload(GeneratedContent.versions),
            selectinload(BulkBatchItem.poster),
        )
        .where(BulkBatchItem.batch_id == batch.batch_id)
        .order_by(BulkBatchItem.row_number.asc())
    ).scalars().all()

    item_responses: List[BulkBatchItemResponse] = []
    for item in items:
        c = item.content
        ver = None
        if c and c.versions:
            ver = next((v for v in c.versions if v.version_number == c.current_version_number), c.versions[-1])
        item_responses.append(
            BulkBatchItemResponse(
                item_id=item.item_id,
                batch_id=item.batch_id,
                row_number=item.row_number,
                keyword_id=item.keyword_id,
                original_keyword=item.original_keyword,
                normalized_keyword=item.normalized_keyword,
                keyword_cluster=item.keyword_cluster,
                primary_intent=item.primary_intent,
                secondary_intent=item.secondary_intent,
                platform=item.platform,
                format_id=item.format_id,
                target_width=item.target_width,
                target_height=item.target_height,
                status=item.status,
                content_id=item.content_id,
                poster_id=item.poster_id,
                publishing_status=item.publishing_status,
                published_post_id=item.published_post_id,
                external_post_id=item.external_post_id,
                external_post_url=item.external_post_url,
                error_message=item.error_message,
                attempts=item.attempts,
                created_at=item.created_at,
                updated_at=item.updated_at,
                category=c.category if c else None,
                template_id=c.template_id if c else None,
                headline=ver.headline if ver else None,
                subheadline=ver.subheadline if ver else None,
                description=ver.description if ver else None,
                bullet_points=list(ver.bullet_points or []) if ver else [],
                cta=ver.cta if ver else None,
                secondary_message=ver.secondary_message if ver else None,
                linkedin_caption=ver.linkedin_caption if ver else None,
                hashtags=list(ver.hashtags or []) if ver else [],
                raw_payload=dict(ver.raw_payload or {}) if ver else {},
                version_id=ver.version_id if ver else None,
                version_number=ver.version_number if ver else None,
                output_path=item.poster.output_path if item.poster else None,
            )
        )

    return BulkBatchDetailResponse(
        batch_id=batch.batch_id,
        source_filename=batch.source_filename,
        sheet_name=batch.sheet_name,
        total_rows=batch.total_rows,
        completed_rows=batch.completed_rows,
        failed_rows=batch.failed_rows,
        status=batch.status,
        created_at=batch.created_at,
        completed_at=batch.completed_at,
        is_active=batch.is_active,
        brand_context=dict(batch.brand_context or {}),
        items=item_responses,
    )


def create_batch_with_items(db: Session, payload: BulkBatchStartRequest) -> BulkBatchDetailResponse:
    # Deactivate prior active batches when intentionally starting a new batch
    prior_active = db.execute(
        select(BulkGenerationBatch).where(BulkGenerationBatch.is_active.is_(True))
    ).scalars().all()
    for b in prior_active:
        b.is_active = False

    batch = BulkGenerationBatch(
        source_filename=payload.source_filename,
        sheet_name=payload.sheet_name,
        total_rows=len(payload.items),
        completed_rows=0,
        failed_rows=0,
        status="running",
        brand_context=payload.brand_context or {},
        is_active=True,
    )
    db.add(batch)
    db.flush()

    seen_kw = set()
    for row in payload.items:
        if row.keyword_id in seen_kw:
            continue
        seen_kw.add(row.keyword_id)
        db.add(
            BulkBatchItem(
                batch_id=batch.batch_id,
                row_number=row.row_number,
                keyword_id=row.keyword_id,
                original_keyword=row.original_keyword,
                normalized_keyword=row.normalized_keyword,
                keyword_cluster=row.keyword_cluster,
                primary_intent=row.primary_intent,
                secondary_intent=row.secondary_intent,
                platform=row.platform,
                format_id=row.format_id,
                target_width=row.target_width,
                target_height=row.target_height,
                status="pending",
                publishing_status="ready",
            )
        )

    batch.total_rows = len(seen_kw)
    db.commit()
    db.refresh(batch)
    return _serialize_batch_detail(db, batch)


def get_batch_detail(db: Session, batch_id: UUID) -> BulkBatchDetailResponse:
    batch = db.get(BulkGenerationBatch, batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Bulk batch not found")
    return _serialize_batch_detail(db, batch)


def get_active_batch_detail(db: Session) -> Optional[BulkBatchDetailResponse]:
    batch = db.execute(
        select(BulkGenerationBatch)
        .where(BulkGenerationBatch.is_active.is_(True))
        .order_by(BulkGenerationBatch.created_at.desc())
        .limit(1)
    ).scalar_one_or_none()
    if not batch:
        return None
    return _serialize_batch_detail(db, batch)


def clear_active_batch(db: Session, batch_id: UUID) -> BulkGenerationBatch:
    batch = db.get(BulkGenerationBatch, batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Bulk batch not found")
    batch.is_active = False
    batch.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(batch)
    return batch


def stop_batch(db: Session, batch_id: UUID, worker_alive: bool = False) -> BulkBatchDetailResponse:
    batch = db.get(BulkGenerationBatch, batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Bulk batch not found")
    items = db.execute(
        select(BulkBatchItem).where(BulkBatchItem.batch_id == batch_id)
    ).scalars().all()
    has_pending_or_proc = any(i.status in ("pending", "processing") for i in items)
    if has_pending_or_proc:
        has_processing = any(i.status == "processing" for i in items)
        batch.status = "stopping" if (worker_alive and has_processing) else "stopped"
        batch.is_active = True
        batch.updated_at = datetime.now(timezone.utc)
        db.commit()
    return _serialize_batch_detail(db, batch)


def resume_batch(db: Session, batch_id: UUID) -> BulkBatchDetailResponse:
    batch = db.get(BulkGenerationBatch, batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Bulk batch not found")
    items = db.execute(
        select(BulkBatchItem).where(BulkBatchItem.batch_id == batch_id)
    ).scalars().all()
    has_pending = any(i.status in ("pending", "processing") for i in items)
    if has_pending:
        batch.status = "running"
        batch.is_active = True
        batch.completed_at = None
        batch.updated_at = datetime.now(timezone.utc)
        db.commit()
    return _serialize_batch_detail(db, batch)


def requeue_failed_items(db: Session, batch_id: UUID) -> BulkBatchDetailResponse:
    batch = db.get(BulkGenerationBatch, batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Bulk batch not found")
    items = db.execute(
        select(BulkBatchItem).where(
            BulkBatchItem.batch_id == batch_id,
            BulkBatchItem.status == "failed",
        )
    ).scalars().all()
    for it in items:
        it.status = "pending"
        it.error_message = None
        it.updated_at = datetime.now(timezone.utc)
    batch.failed_rows = 0
    batch.status = "running"
    batch.is_active = True
    batch.completed_at = None
    batch.updated_at = datetime.now(timezone.utc)
    db.commit()
    return _serialize_batch_detail(db, batch)


def get_workspace_setting(db: Session, key: str) -> Optional[WorkspaceSetting]:
    return db.get(WorkspaceSetting, key)


def upsert_workspace_setting(db: Session, key: str, value: dict) -> WorkspaceSetting:
    row = db.get(WorkspaceSetting, key)
    if row is None:
        row = WorkspaceSetting(
            setting_key=key,
            setting_value=dict(value or {}),
            updated_at=datetime.now(timezone.utc),
        )
        db.add(row)
    else:
        row.setting_value = dict(value or {})
        row.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(row)
    return row
