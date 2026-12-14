from datetime import datetime, timezone
from typing import List, Optional
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from backend.app.models.content_v2 import (
    BulkGenerationBatch,
    ContentReview,
    ContentVersion,
    GeneratedContent,
    PosterV2,
)
from backend.app.schemas.content_v2 import (
    BulkBatchCreate,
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
    return poster


def list_posters_v2(
    db: Session,
    content_id: Optional[UUID] = None,
    limit: int = 50,
    offset: int = 0,
) -> List[PosterV2]:
    stmt = select(PosterV2)
    if content_id:
        stmt = stmt.where(PosterV2.content_id == content_id)
    stmt = stmt.order_by(PosterV2.rendered_at.desc()).limit(limit).offset(offset)
    return list(db.execute(stmt).scalars().all())
