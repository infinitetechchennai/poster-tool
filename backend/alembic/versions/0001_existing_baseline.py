"""Existing ai_img database baseline (17 pre-existing tables).

Revision ID: 0001_existing_baseline
Revises:
Create Date: 2026-12-14 14:00:00

"""
from typing import Sequence, Union

# revision identifiers, used by Alembic.
revision: str = "0001_existing_baseline"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Baseline stamp for the 17 pre-existing tables in ai_img."""
    pass


def downgrade() -> None:
    """Baseline cannot be downgraded past initial state."""
    pass
