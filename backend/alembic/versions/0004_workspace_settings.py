"""Add workspace_settings table for brand settings and autopost schedule.

Revision ID: 0004_workspace_settings
Revises: 0003_bulk_jobs_and_publishing
Create Date: 2026-12-16 16:55:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0004_workspace_settings"
down_revision: Union[str, None] = "0003_bulk_jobs_and_publishing"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "workspace_settings",
        sa.Column("setting_key", sa.String(length=64), primary_key=True),
        sa.Column(
            "setting_value",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'{}'::jsonb"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("NOW()"),
        ),
    )


def downgrade() -> None:
    op.drop_table("workspace_settings")

