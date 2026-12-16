from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


ReviewStatus = Literal["draft", "pending_review", "approved", "rejected", "revision_required"]
ContentOrigin = Literal["ai_generated", "user_edited", "restored"]
SourceMode = Literal["single", "excel_bulk", "text_topics", "manual"]
BatchStatus = Literal["pending", "queued", "running", "stopping", "stopped", "completed", "partial", "failed"]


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
    # Enriched fields for My Posts & Bulk Review
    source_mode: Optional[str] = None
    keyword_id: Optional[str] = None
    original_keyword: Optional[str] = None
    batch_id: Optional[UUID] = None
    category: Optional[str] = None
    template_id: Optional[str] = None
    platform: Optional[str] = None
    format_id: Optional[str] = None
    headline: Optional[str] = None
    subheadline: Optional[str] = None
    description: Optional[str] = None
    points: List[str] = Field(default_factory=list)
    cta: Optional[str] = None
    secondary_message: Optional[str] = None
    linkedin_caption: Optional[str] = None
    hashtags: List[str] = Field(default_factory=list)
    raw_payload: Dict[str, Any] = Field(default_factory=dict)
    review_status: Optional[str] = None
    publishing_status: Optional[str] = None
    external_post_id: Optional[str] = None
    external_post_url: Optional[str] = None


class BulkBatchItemInput(BaseModel):
    row_number: int = Field(..., ge=1)
    keyword_id: str = Field(..., min_length=1, max_length=64)
    original_keyword: str = Field(..., min_length=1)
    normalized_keyword: Optional[str] = None
    keyword_cluster: Optional[str] = None
    primary_intent: Optional[str] = None
    secondary_intent: Optional[str] = None
    platform: str = Field("Instagram", max_length=64)
    format_id: str = Field("instagram-square", max_length=64)
    target_width: int = Field(1080, gt=0)
    target_height: int = Field(1080, gt=0)


class BulkBatchStartRequest(BaseModel):
    source_filename: str = Field(..., min_length=1, max_length=255)
    sheet_name: Optional[str] = Field("Master Intent", max_length=128)
    brand_context: Dict[str, Any] = Field(default_factory=dict)
    items: List[BulkBatchItemInput] = Field(..., min_length=1)


class BulkBatchItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    item_id: UUID
    batch_id: UUID
    row_number: int
    keyword_id: str
    original_keyword: str
    normalized_keyword: Optional[str] = None
    keyword_cluster: Optional[str] = None
    primary_intent: Optional[str] = None
    secondary_intent: Optional[str] = None
    platform: str
    format_id: str
    target_width: int
    target_height: int
    status: str
    content_id: Optional[UUID] = None
    poster_id: Optional[UUID] = None
    publishing_status: str = "ready"
    published_post_id: Optional[UUID] = None
    external_post_id: Optional[str] = None
    external_post_url: Optional[str] = None
    error_message: Optional[str] = None
    attempts: int = 0
    created_at: datetime
    updated_at: datetime
    # Hydrated content/poster snapshot
    category: Optional[str] = None
    template_id: Optional[str] = None
    headline: Optional[str] = None
    subheadline: Optional[str] = None
    description: Optional[str] = None
    bullet_points: List[str] = Field(default_factory=list)
    cta: Optional[str] = None
    secondary_message: Optional[str] = None
    linkedin_caption: Optional[str] = None
    hashtags: List[str] = Field(default_factory=list)
    raw_payload: Dict[str, Any] = Field(default_factory=dict)
    version_id: Optional[UUID] = None
    version_number: Optional[int] = None
    output_path: Optional[str] = None


class BulkBatchDetailResponse(BulkBatchResponse):
    is_active: bool = True
    brand_context: Dict[str, Any] = Field(default_factory=dict)
    items: List[BulkBatchItemResponse] = Field(default_factory=list)


class WorkspaceSettingPayload(BaseModel):
    setting_value: Dict[str, Any] = Field(default_factory=dict)


class WorkspaceSettingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    setting_key: str
    setting_value: Dict[str, Any] = Field(default_factory=dict)
    updated_at: Optional[datetime] = None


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
