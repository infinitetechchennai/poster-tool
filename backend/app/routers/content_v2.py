from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from backend.app.db.session import get_db
from backend.app.repositories import content_v2_repo
from backend.app.schemas.content_v2 import (
    BulkBatchCreate,
    BulkBatchResponse,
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
)

router = APIRouter(prefix="/api/v2", tags=["Content Versioning & Reviews"])


@router.post("/batches", response_model=BulkBatchResponse, status_code=201)
def create_bulk_batch(payload: BulkBatchCreate, db: Session = Depends(get_db)):
    return content_v2_repo.create_batch(db, payload)


@router.patch("/batches/{batch_id}", response_model=BulkBatchResponse)
def update_bulk_batch(batch_id: UUID, payload: BulkBatchUpdate, db: Session = Depends(get_db)):
    return content_v2_repo.update_batch(db, batch_id, payload)


@router.get("/batches/{batch_id}", response_model=BulkBatchResponse)
def get_bulk_batch(batch_id: UUID, db: Session = Depends(get_db)):
    return content_v2_repo.get_batch(db, batch_id)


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
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
):
    return content_v2_repo.list_posters_v2(db, content_id=content_id, limit=limit, offset=offset)
