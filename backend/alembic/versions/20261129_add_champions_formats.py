"""Add dynamic competition formats to Champions categories.

Revision ID: 20261129_formats
Revises:
Create Date: 2026-11-29
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "20261129_formats"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "competition_categories",
        sa.Column("format_code", sa.String(length=50), nullable=False, server_default="quiz"),
    )
    op.add_column(
        "competition_categories",
        sa.Column("format_config", postgresql.JSONB(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("competition_categories", "format_config")
    op.drop_column("competition_categories", "format_code")
