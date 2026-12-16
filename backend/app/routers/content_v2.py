from pathlib import Path
from typing import List, Optional
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from backend.app.db.session import get_db
from backend.app.repositories import content_v2_repo
from backend.app.services.bulk_job_runner import (
    clear_stop_batch,
    request_stop_batch,
    start_batch_worker,
)
from backend.app.schemas.content_v2 import (
    BulkBatchCreate,
    BulkBatchDetailResponse,
    BulkBatchResponse,
    BulkBatchStartRequest,
    BulkBatchUpdate,
    ContentReviewCreate,
    ContentReviewResponse,
    ContentVersionPayload,
    ContentVersionResponse,
    GeneratedContentCreate,
    GeneratedContentDetailResponse,
    GeneratedContentSummaryResponse,
    PosterV2Create,
    PosterV2Response,
    WorkspaceSettingPayload,
    WorkspaceSettingResponse,
)

router = APIRouter(prefix="/api/v2", tags=["Content Versioning & Reviews"])


@router.post("/batches", response_model=BulkBatchResponse, status_code=201)
def create_bulk_batch(payload: BulkBatchCreate, db: Session = Depends(get_db)):
    return content_v2_repo.create_batch(db, payload)


@router.post("/batches/start", response_model=BulkBatchDetailResponse, status_code=201)
def start_bulk_batch(payload: BulkBatchStartRequest, db: Session = Depends(get_db)):
    detail = content_v2_repo.create_batch_with_items(db, payload)
    start_batch_worker(detail.batch_id)
    return detail


@router.get("/batches/active", response_model=Optional[BulkBatchDetailResponse])
def get_active_bulk_batch(db: Session = Depends(get_db)):
    detail = content_v2_repo.get_active_batch_detail(db)
    if detail and detail.status == "running" and any(i.status in ("pending", "processing") for i in detail.items):
        start_batch_worker(detail.batch_id)
    return detail


@router.patch("/batches/{batch_id}", response_model=BulkBatchResponse)
def update_bulk_batch(batch_id: UUID, payload: BulkBatchUpdate, db: Session = Depends(get_db)):
    return content_v2_repo.update_batch(db, batch_id, payload)


@router.get("/batches/{batch_id}", response_model=BulkBatchDetailResponse)
def get_bulk_batch(batch_id: UUID, db: Session = Depends(get_db)):
    return content_v2_repo.get_batch_detail(db, batch_id)


@router.post("/batches/{batch_id}/stop", response_model=BulkBatchDetailResponse)
def stop_bulk_batch(batch_id: UUID, db: Session = Depends(get_db)):
    worker_alive = request_stop_batch(batch_id)
    return content_v2_repo.stop_batch(db, batch_id, worker_alive=worker_alive)


@router.post("/batches/{batch_id}/resume", response_model=BulkBatchDetailResponse)
def resume_bulk_batch(batch_id: UUID, db: Session = Depends(get_db)):
    clear_stop_batch(batch_id)
    detail = content_v2_repo.resume_batch(db, batch_id)
    if any(i.status in ("pending", "processing") for i in detail.items):
        start_batch_worker(batch_id)
    return detail


@router.post("/batches/{batch_id}/retry-failed", response_model=BulkBatchDetailResponse)
def retry_failed_bulk_batch(batch_id: UUID, db: Session = Depends(get_db)):
    clear_stop_batch(batch_id)
    detail = content_v2_repo.requeue_failed_items(db, batch_id)
    if any(i.status == "pending" for i in detail.items):
        start_batch_worker(batch_id)
    return detail


@router.post("/batches/{batch_id}/clear", response_model=BulkBatchResponse)
def clear_active_bulk_batch(batch_id: UUID, db: Session = Depends(get_db)):
    request_stop_batch(batch_id)
    return content_v2_repo.clear_active_batch(db, batch_id)


@router.post("/contents", response_model=GeneratedContentDetailResponse, status_code=201)
def create_generated_content(payload: GeneratedContentCreate, db: Session = Depends(get_db)):
    return content_v2_repo.create_content(db, payload)


@router.get("/contents", response_model=List[GeneratedContentSummaryResponse])
def list_generated_contents(
    category: Optional[str] = Query(None),
    review_status: Optional[str] = Query(None),
    batch_id: Optional[UUID] = Query(None),
    include_archived: bool = Query(False),
    search: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    return content_v2_repo.list_contents(
        db,
        category=category,
        review_status=review_status,
        batch_id=batch_id,
        include_archived=include_archived,
        search=search,
        limit=limit,
        offset=offset,
    )


@router.get("/contents/{content_id}", response_model=GeneratedContentDetailResponse)
def get_generated_content(content_id: UUID, db: Session = Depends(get_db)):
    return content_v2_repo.get_content_detail(db, content_id)


@router.post("/contents/{content_id}/versions", response_model=ContentVersionResponse, status_code=201)
def append_content_version(content_id: UUID, payload: ContentVersionPayload, db: Session = Depends(get_db)):
    return content_v2_repo.add_version(db, content_id, payload)


@router.post("/contents/{content_id}/restore/{version_number}", response_model=ContentVersionResponse, status_code=201)
def restore_content_version(
    content_id: UUID,
    version_number: int,
    created_by: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    return content_v2_repo.restore_version(db, content_id, version_number, created_by=created_by)


@router.post("/contents/{content_id}/reviews", response_model=ContentReviewResponse, status_code=201)
def create_content_review(content_id: UUID, payload: ContentReviewCreate, db: Session = Depends(get_db)):
    return content_v2_repo.add_review(db, content_id, payload)


@router.post("/contents/{content_id}/archive", response_model=GeneratedContentDetailResponse)
def archive_generated_content(
    content_id: UUID,
    archived: bool = Query(True),
    db: Session = Depends(get_db),
):
    return content_v2_repo.set_archived(db, content_id, archived=archived)


@router.post("/posters", response_model=PosterV2Response, status_code=201)
def save_poster_metadata(payload: PosterV2Create, db: Session = Depends(get_db)):
    return content_v2_repo.create_poster_metadata(db, payload)


@router.get("/posters", response_model=List[PosterV2Response])
def list_posters_v2(
    content_id: Optional[UUID] = Query(None),
    platform: Optional[str] = Query(None),
    batch_id: Optional[UUID] = Query(None),
    publishing_status: Optional[str] = Query(None),
    source_mode: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    return content_v2_repo.list_posters_v2(
        db,
        content_id=content_id,
        platform=platform,
        batch_id=batch_id,
        publishing_status=publishing_status,
        source_mode=source_mode,
        limit=limit,
        offset=offset,
    )


@router.get("/settings/{setting_key}", response_model=WorkspaceSettingResponse)
def get_workspace_setting(setting_key: str, db: Session = Depends(get_db)):
    if setting_key not in ("brand", "autopost-schedule"):
        raise HTTPException(status_code=404, detail="Unknown workspace setting key")
    row = content_v2_repo.get_workspace_setting(db, setting_key)
    if not row:
        return WorkspaceSettingResponse(setting_key=setting_key, setting_value={}, updated_at=None)
    return row


@router.put("/settings/{setting_key}", response_model=WorkspaceSettingResponse)
def put_workspace_setting(setting_key: str, payload: WorkspaceSettingPayload, db: Session = Depends(get_db)):
    if setting_key not in ("brand", "autopost-schedule"):
        raise HTTPException(status_code=404, detail="Unknown workspace setting key")
    return content_v2_repo.upsert_workspace_setting(db, setting_key, payload.setting_value)


@router.post("/brand/logo")
async def upload_brand_logo(file: UploadFile = File(...)):
    from backend.app.config.settings import settings

    allowed_ext = {".png", ".jpg", ".jpeg", ".svg", ".webp"}
    ext = Path(file.filename or "logo.png").suffix.lower()
    if ext not in allowed_ext:
        raise HTTPException(status_code=400, detail="Unsupported logo format. Use PNG, JPG, SVG, or WebP.")
    data = await file.read()
    if not data or len(data) > 2 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Logo file must be non-empty and under 2MB.")

    logos_dir = Path(settings.ASSETS_DIR) / "logos"
    logos_dir.mkdir(parents=True, exist_ok=True)
    filename = f"brand_logo_{uuid4().hex[:12]}{ext}"
    (logos_dir / filename).write_bytes(data)
    return {"logo_url": f"/assets/logos/{filename}"}
