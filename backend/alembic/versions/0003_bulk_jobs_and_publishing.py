"""Add bulk_batch_items table and batch active/brand_context columns.

Revision ID: 0003_bulk_jobs_and_publishing
Revises: 0002_content_versioning
Create Date: 2026-12-15 19:45:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0003_bulk_jobs_and_publishing"
down_revision: Union[str, None] = "0002_content_versioning"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "bulk_generation_batches",
        sa.Column("brand_context", postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default=sa.text("'{}'::jsonb")),
    )
    op.add_column(
        "bulk_generation_batches",
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("TRUE")),
    )
    op.add_column(
        "bulk_generation_batches",
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("NOW()")),
    )

    op.create_table(
        "bulk_batch_items",
        sa.Column("item_id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column(
            "batch_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("bulk_generation_batches.batch_id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("row_number", sa.Integer(), nullable=False),
        sa.Column("keyword_id", sa.String(length=64), nullable=False),
        sa.Column("original_keyword", sa.Text(), nullable=False),
        sa.Column("normalized_keyword", sa.Text(), nullable=True),
        sa.Column("keyword_cluster", sa.String(length=128), nullable=True),
        sa.Column("primary_intent", sa.String(length=128), nullable=True),
        sa.Column("secondary_intent", sa.String(length=128), nullable=True),
        sa.Column("platform", sa.String(length=64), nullable=False, server_default="Instagram"),
        sa.Column("format_id", sa.String(length=64), nullable=False, server_default="instagram-square"),
        sa.Column("target_width", sa.Integer(), nullable=False, server_default="1080"),
        sa.Column("target_height", sa.Integer(), nullable=False, server_default="1080"),
        sa.Column("status", sa.String(length=32), nullable=False, server_default="pending"),
        sa.Column(
            "content_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("generated_contents.content_id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "poster_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("posters.poster_id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("publishing_status", sa.String(length=32), nullable=False, server_default="ready"),
        sa.Column("published_post_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("external_post_id", sa.String(length=256), nullable=True),
        sa.Column("external_post_url", sa.Text(), nullable=True),
        sa.Column("error_message", sa.Text(), nullable=True),
        sa.Column("attempts", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("NOW()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("NOW()")),
        sa.UniqueConstraint("batch_id", "keyword_id", name="uq_batch_item_keyword"),
    )
    op.create_index("idx_bulk_batch_items_batch_id", "bulk_batch_items", ["batch_id"])
    op.create_index("idx_bulk_batch_items_status", "bulk_batch_items", ["status"])


def downgrade() -> None:
    op.drop_index("idx_bulk_batch_items_status", table_name="bulk_batch_items")
    op.drop_index("idx_bulk_batch_items_batch_id", table_name="bulk_batch_items")
    op.drop_table("bulk_batch_items")
    op.drop_column("bulk_generation_batches", "updated_at")
    op.drop_column("bulk_generation_batches", "is_active")
    op.drop_column("bulk_generation_batches", "brand_context")

