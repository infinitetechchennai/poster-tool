"""Add bulk_generation_batches, generated_contents, content_versions, content_reviews, and link posters.

Revision ID: 0002_content_versioning_and_reviews
Revises: 0001_existing_baseline
Create Date: 2026-12-14 14:01:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "0002_content_versioning"
down_revision: Union[str, None] = "0001_existing_baseline"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "bulk_generation_batches",
        sa.Column("batch_id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("source_filename", sa.String(length=255), nullable=False),
        sa.Column("sheet_name", sa.String(length=128), nullable=True),
        sa.Column("total_rows", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("completed_rows", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("failed_rows", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("status", sa.String(length=32), nullable=False, server_default="pending"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("NOW()")),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table(
        "generated_contents",
        sa.Column("content_id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("source_mode", sa.String(length=32), nullable=False, server_default="single"),
        sa.Column(
            "batch_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("bulk_generation_batches.batch_id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("keyword_id", sa.String(length=64), nullable=True),
        sa.Column("topic", sa.Text(), nullable=False),
        sa.Column("category", sa.String(length=64), nullable=False),
        sa.Column("template_id", sa.String(length=128), nullable=False),
        sa.Column("platform", sa.String(length=64), nullable=True),
        sa.Column("format_id", sa.String(length=64), nullable=False, server_default="instagram-square"),
        sa.Column("review_status", sa.String(length=32), nullable=False, server_default="draft"),
        sa.Column("current_version_number", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("is_archived", sa.Boolean(), nullable=False, server_default=sa.text("FALSE")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("NOW()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("NOW()")),
    )
    op.create_index("idx_generated_contents_review_status", "generated_contents", ["review_status"])
    op.create_index("idx_generated_contents_batch_id", "generated_contents", ["batch_id"])
    op.create_index("idx_generated_contents_created_at", "generated_contents", ["created_at"])

    op.create_table(
        "content_versions",
        sa.Column("version_id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column(
            "content_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("generated_contents.content_id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("version_number", sa.Integer(), nullable=False),
        sa.Column("origin", sa.String(length=32), nullable=False, server_default="ai_generated"),
        sa.Column(
            "restored_from_version_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("content_versions.version_id", ondelete="RESTRICT"),
            nullable=True,
        ),
        sa.Column("model_used", sa.String(length=128), nullable=True),
        sa.Column("headline", sa.Text(), nullable=False),
        sa.Column("subheadline", sa.Text(), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("bullet_points", postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default=sa.text("'[]'::jsonb")),
        sa.Column("cta", sa.Text(), nullable=True),
        sa.Column("secondary_message", sa.Text(), nullable=True),
        sa.Column("linkedin_caption", sa.Text(), nullable=True),
        sa.Column("hashtags", postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default=sa.text("'[]'::jsonb")),
        sa.Column("raw_payload", postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default=sa.text("'{}'::jsonb")),
        sa.Column("change_summary", sa.Text(), nullable=True),
        sa.Column("created_by", sa.String(length=128), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("NOW()")),
        sa.UniqueConstraint("content_id", "version_number", name="uq_content_version_number"),
        sa.CheckConstraint(
            "restored_from_version_id IS NULL OR restored_from_version_id <> version_id",
            name="chk_no_self_restore",
        ),
    )
    op.create_index("idx_content_versions_content_id", "content_versions", ["content_id"])

    op.create_table(
        "content_reviews",
        sa.Column("review_id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column(
            "content_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("generated_contents.content_id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "version_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("content_versions.version_id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("from_status", sa.String(length=32), nullable=True),
        sa.Column("to_status", sa.String(length=32), nullable=False),
        sa.Column("reviewer_name", sa.String(length=128), nullable=True),
        sa.Column("feedback", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("NOW()")),
    )
    op.create_index("idx_content_reviews_content_created", "content_reviews", ["content_id", "created_at"])

    # Additive, backward-compatible changes to existing posters table
    op.add_column("posters", sa.Column("content_id", postgresql.UUID(as_uuid=True), nullable=True))
    op.add_column("posters", sa.Column("version_id", postgresql.UUID(as_uuid=True), nullable=True))
    op.create_foreign_key(
        "fk_posters_content_id",
        "posters",
        "generated_contents",
        ["content_id"],
        ["content_id"],
        ondelete="RESTRICT",
    )
    op.create_foreign_key(
        "fk_posters_version_id",
        "posters",
        "content_versions",
        ["version_id"],
        ["version_id"],
        ondelete="SET NULL",
    )
    op.alter_column("posters", "poster_content_id", existing_type=postgresql.UUID(as_uuid=True), nullable=True)
    op.create_check_constraint(
        "chk_posters_content_anchor",
        "posters",
        "poster_content_id IS NOT NULL OR content_id IS NOT NULL",
    )
    op.create_index("idx_posters_content_id", "posters", ["content_id"])
    op.create_index("idx_posters_version_id", "posters", ["version_id"])


def downgrade() -> None:
    bind = op.get_bind()
    orphan_count = bind.execute(
        sa.text("SELECT COUNT(*) FROM posters WHERE poster_content_id IS NULL;")
    ).scalar()
    if orphan_count and orphan_count > 0:
        raise RuntimeError(
            f"Cannot downgrade 0002_content_versioning: {orphan_count} poster row(s) "
            "have poster_content_id IS NULL. Archive or migrate those v2 poster rows before rolling back."
        )

    op.drop_index("idx_posters_version_id", table_name="posters")
    op.drop_index("idx_posters_content_id", table_name="posters")
    op.drop_constraint("chk_posters_content_anchor", "posters", type_="check")
    op.alter_column("posters", "poster_content_id", existing_type=postgresql.UUID(as_uuid=True), nullable=False)
    op.drop_constraint("fk_posters_version_id", "posters", type_="foreignkey")
    op.drop_constraint("fk_posters_content_id", "posters", type_="foreignkey")
    op.drop_column("posters", "version_id")
    op.drop_column("posters", "content_id")

    op.drop_index("idx_content_reviews_content_created", table_name="content_reviews")
    op.drop_table("content_reviews")

    op.drop_index("idx_content_versions_content_id", table_name="content_versions")
    op.drop_table("content_versions")

    op.drop_index("idx_generated_contents_created_at", table_name="generated_contents")
    op.drop_index("idx_generated_contents_batch_id", table_name="generated_contents")
    op.drop_index("idx_generated_contents_review_status", table_name="generated_contents")
    op.drop_table("generated_contents")

    op.drop_table("bulk_generation_batches")
