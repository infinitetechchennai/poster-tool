import uuid
from datetime import datetime
from typing import Any, List, Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.app.db.base import Base


class BulkGenerationBatch(Base):
    __tablename__ = "bulk_generation_batches"

    batch_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    source_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    sheet_name: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    total_rows: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    completed_rows: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    failed_rows: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="pending")
    brand_context: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False, server_default=text("'{}'::jsonb"))
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, server_default=text("TRUE"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("NOW()"))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("NOW()"))
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    contents: Mapped[List["GeneratedContent"]] = relationship("GeneratedContent", back_populates="batch")
    items: Mapped[List["BulkBatchItem"]] = relationship(
        "BulkBatchItem",
        back_populates="batch",
        order_by="BulkBatchItem.row_number.asc()",
        cascade="all, delete-orphan",
    )


class BulkBatchItem(Base):
    __tablename__ = "bulk_batch_items"
    __table_args__ = (
        UniqueConstraint("batch_id", "keyword_id", name="uq_batch_item_keyword"),
    )

    item_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    batch_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("bulk_generation_batches.batch_id", ondelete="CASCADE"),
        nullable=False,
    )
    row_number: Mapped[int] = mapped_column(Integer, nullable=False)
    keyword_id: Mapped[str] = mapped_column(String(64), nullable=False)
    original_keyword: Mapped[str] = mapped_column(Text, nullable=False)
    normalized_keyword: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    keyword_cluster: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    primary_intent: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    secondary_intent: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    platform: Mapped[str] = mapped_column(String(64), nullable=False, default="Instagram")
    format_id: Mapped[str] = mapped_column(String(64), nullable=False, default="instagram-square")
    target_width: Mapped[int] = mapped_column(Integer, nullable=False, default=1080)
    target_height: Mapped[int] = mapped_column(Integer, nullable=False, default=1080)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="pending")
    content_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("generated_contents.content_id", ondelete="SET NULL"),
        nullable=True,
    )
    poster_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("posters.poster_id", ondelete="SET NULL"),
        nullable=True,
    )
    publishing_status: Mapped[str] = mapped_column(String(32), nullable=False, default="ready")
    published_post_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), nullable=True)
    external_post_id: Mapped[Optional[str]] = mapped_column(String(256), nullable=True)
    external_post_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    attempts: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("NOW()"))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("NOW()"))

    batch: Mapped["BulkGenerationBatch"] = relationship("BulkGenerationBatch", back_populates="items")
    content: Mapped[Optional["GeneratedContent"]] = relationship("GeneratedContent", foreign_keys=[content_id])
    poster: Mapped[Optional["PosterV2"]] = relationship("PosterV2", foreign_keys=[poster_id])


class GeneratedContent(Base):
    __tablename__ = "generated_contents"

    content_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    source_mode: Mapped[str] = mapped_column(String(32), nullable=False, default="single")
    batch_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("bulk_generation_batches.batch_id", ondelete="SET NULL"),
        nullable=True,
    )
    keyword_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    topic: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    template_id: Mapped[str] = mapped_column(String(128), nullable=False)
    platform: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    format_id: Mapped[str] = mapped_column(String(64), nullable=False, default="instagram-square")
    review_status: Mapped[str] = mapped_column(String(32), nullable=False, default="draft")
    current_version_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_archived: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("NOW()"))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("NOW()"))

    batch: Mapped[Optional["BulkGenerationBatch"]] = relationship("BulkGenerationBatch", back_populates="contents")
    versions: Mapped[List["ContentVersion"]] = relationship(
        "ContentVersion",
        back_populates="content",
        order_by="ContentVersion.version_number.asc()",
    )
    reviews: Mapped[List["ContentReview"]] = relationship(
        "ContentReview",
        back_populates="content",
        order_by="ContentReview.created_at.asc()",
    )
    posters: Mapped[List["PosterV2"]] = relationship(
        "PosterV2",
        back_populates="content",
        order_by="PosterV2.rendered_at.desc()",
    )


class ContentVersion(Base):
    __tablename__ = "content_versions"
    __table_args__ = (
        UniqueConstraint("content_id", "version_number", name="uq_content_version_number"),
        CheckConstraint(
            "restored_from_version_id IS NULL OR restored_from_version_id <> version_id",
            name="chk_no_self_restore",
        ),
    )

    version_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    content_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("generated_contents.content_id", ondelete="RESTRICT"),
        nullable=False,
    )
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    origin: Mapped[str] = mapped_column(String(32), nullable=False, default="ai_generated")
    restored_from_version_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("content_versions.version_id", ondelete="RESTRICT"),
        nullable=True,
    )
    model_used: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    headline: Mapped[str] = mapped_column(Text, nullable=False)
    subheadline: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    bullet_points: Mapped[List[Any]] = mapped_column(JSONB, nullable=False, default=list)
    cta: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    secondary_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    linkedin_caption: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    hashtags: Mapped[List[Any]] = mapped_column(JSONB, nullable=False, default=list)
    raw_payload: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)
    change_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_by: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("NOW()"))

    content: Mapped["GeneratedContent"] = relationship("GeneratedContent", back_populates="versions")
    reviews: Mapped[List["ContentReview"]] = relationship("ContentReview", back_populates="version")


class ContentReview(Base):
    __tablename__ = "content_reviews"

    review_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    content_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("generated_contents.content_id", ondelete="RESTRICT"),
        nullable=False,
    )
    version_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("content_versions.version_id", ondelete="RESTRICT"),
        nullable=False,
    )
    from_status: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    to_status: Mapped[str] = mapped_column(String(32), nullable=False)
    reviewer_name: Mapped[Optional[str]] = mapped_column(String(128), nullable=True)
    feedback: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("NOW()"))

    content: Mapped["GeneratedContent"] = relationship("GeneratedContent", back_populates="reviews")
    version: Mapped["ContentVersion"] = relationship("ContentVersion", back_populates="reviews")


class PosterV2(Base):
    __tablename__ = "posters"
    __table_args__ = (
        CheckConstraint(
            "poster_content_id IS NOT NULL OR content_id IS NOT NULL",
            name="chk_posters_content_anchor",
        ),
    )

    poster_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    poster_content_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), nullable=True)
    asset_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), nullable=True)
    content_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("generated_contents.content_id", ondelete="RESTRICT"),
        nullable=True,
    )
    version_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("content_versions.version_id", ondelete="SET NULL"),
        nullable=True,
    )
    render_engine: Mapped[str] = mapped_column(String(64), nullable=False, default="canvas_web")
    output_format: Mapped[str] = mapped_column(String(16), nullable=False, default="png")
    output_path: Mapped[str] = mapped_column(Text, nullable=False)
    dimensions_width: Mapped[int] = mapped_column(Integer, nullable=False)
    dimensions_height: Mapped[int] = mapped_column(Integer, nullable=False)
    rendered_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, server_default=text("NOW()"))

    content: Mapped[Optional["GeneratedContent"]] = relationship("GeneratedContent", back_populates="posters")


class WorkspaceSetting(Base):
    __tablename__ = "workspace_settings"

    setting_key: Mapped[str] = mapped_column(String(64), primary_key=True)
    setting_value: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
        server_default=text("'{}'::jsonb"),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("NOW()"),
    )
