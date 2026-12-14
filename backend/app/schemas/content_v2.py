from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


ReviewStatus = Literal["draft", "pending_review", "approved", "rejected", "revision_required"]
ContentOrigin = Literal["ai_generated", "user_edited", "restored"]
SourceMode = Literal["single", "excel_bulk", "manual"]
BatchStatus = Literal["pending", "running", "completed", "partial", "failed"]


class BulkBatchCreate(BaseModel):
    source_filename: str = Field(..., min_length=1, max_length=255)
    sheet_name: Optional[str] = Field(None, max_length=128)
    total_rows: int = Field(0, ge=0)


class BulkBatchUpdate(BaseModel):
    completed_rows: Optional[int] = Field(None, ge=0)
    failed_rows: Optional[int] = Field(None, ge=0)
    status: Optional[BatchStatus] = None


class BulkBatchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    batch_id: UUID
    source_filename: str
    sheet_name: Optional[str] = None
    total_rows: int
    completed_rows: int
    failed_rows: int
    status: str
    created_at: datetime
    completed_at: Optional[datetime] = None


class ContentVersionPayload(BaseModel):
    origin: ContentOrigin = "ai_generated"
    model_used: Optional[str] = Field(None, max_length=128)
    headline: str = Field(..., min_length=1)
    subheadline: Optional[str] = None
    description: Optional[str] = None
    bullet_points: List[str] = Field(default_factory=list)
    cta: Optional[str] = None
    secondary_message: Optional[str] = None
    linkedin_caption: Optional[str] = None
    hashtags: List[str] = Field(default_factory=list)
    raw_payload: Dict[str, Any] = Field(default_factory=dict)
    change_summary: Optional[str] = None
    created_by: Optional[str] = Field(None, max_length=128)


class ContentVersionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    version_id: UUID
    content_id: UUID
    version_number: int
    origin: str
    restored_from_version_id: Optional[UUID] = None
    model_used: Optional[str] = None
    headline: str
    subheadline: Optional[str] = None
    description: Optional[str] = None
    bullet_points: List[Any]
    cta: Optional[str] = None
    secondary_message: Optional[str] = None
    linkedin_caption: Optional[str] = None
    hashtags: List[Any]
    raw_payload: Dict[str, Any]
    change_summary: Optional[str] = None
    created_by: Optional[str] = None
    created_at: datetime


class GeneratedContentCreate(BaseModel):
    source_mode: SourceMode = "single"
    batch_id: Optional[UUID] = None
    keyword_id: Optional[str] = Field(None, max_length=64)
    topic: str = Field(..., min_length=1)
    category: str = Field(..., min_length=1, max_length=64)
    template_id: str = Field(..., min_length=1, max_length=128)
    platform: Optional[str] = Field(None, max_length=64)
    format_id: str = Field("instagram-square", min_length=1, max_length=64)
    initial_version: ContentVersionPayload


class ContentReviewCreate(BaseModel):
    version_id: Optional[UUID] = None
    to_status: ReviewStatus
    reviewer_name: Optional[str] = Field(None, max_length=128)
    feedback: Optional[str] = None


class ContentReviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    review_id: UUID
    content_id: UUID
    version_id: UUID
    from_status: Optional[str] = None
    to_status: str
    reviewer_name: Optional[str] = None
    feedback: Optional[str] = None
    created_at: datetime


class PosterV2Create(BaseModel):
    content_id: UUID
    version_id: Optional[UUID] = None
    render_engine: str = Field("canvas_web", min_length=1, max_length=64)
    output_format: str = Field("png", min_length=1, max_length=16)
    output_path: Optional[str] = None
    data_url: Optional[str] = None
    dimensions_width: int = Field(..., gt=0)
    dimensions_height: int = Field(..., gt=0)


class PosterV2Response(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    poster_id: UUID
    poster_content_id: Optional[UUID] = None
    content_id: Optional[UUID] = None
    version_id: Optional[UUID] = None
    render_engine: str
    output_format: str
    output_path: str
    dimensions_width: int
    dimensions_height: int
    rendered_at: datetime


class GeneratedContentSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    content_id: UUID
    source_mode: str
    batch_id: Optional[UUID] = None
    keyword_id: Optional[str] = None
    topic: str
    category: str
    template_id: str
    platform: Optional[str] = None
    format_id: str
    review_status: str
    current_version_number: int
    is_archived: bool
    created_at: datetime
    updated_at: datetime


class GeneratedContentDetailResponse(GeneratedContentSummaryResponse):
    versions: List[ContentVersionResponse] = Field(default_factory=list)
    reviews: List[ContentReviewResponse] = Field(default_factory=list)
    posters: List[PosterV2Response] = Field(default_factory=list)
