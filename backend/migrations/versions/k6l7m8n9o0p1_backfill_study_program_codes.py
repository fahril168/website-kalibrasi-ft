"""backfill study program codes

Revision ID: k6l7m8n9o0p1
Revises: j5k6l7m8n9o0
"""
from typing import Sequence, Union
from alembic import op

revision: str = "k6l7m8n9o0p1"
down_revision: Union[str, Sequence[str], None] = "j5k6l7m8n9o0"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        UPDATE study_programs SET code = CASE name
            WHEN 'Teknik Sipil' THEN 'E1A1'
            WHEN 'Teknik Lingkungan dan Rekayasa Infrastruktur' THEN 'E1F1'
            WHEN 'Teknik Arsitektur' THEN 'E1B1'
            WHEN 'Teknik Elektro' THEN 'E1D1'
            WHEN 'Teknik Mesin' THEN 'E1C1'
            WHEN 'Teknik Kelautan' THEN 'E1G1'
            WHEN 'Informatika' THEN 'E1E1'
            ELSE code
        END
        WHERE code IS NULL
    """)


def downgrade() -> None:
    op.execute("""
        UPDATE study_programs SET code = NULL
        WHERE name IN (
            'Teknik Sipil',
            'Teknik Lingkungan dan Rekayasa Infrastruktur',
            'Teknik Arsitektur',
            'Teknik Elektro',
            'Teknik Mesin',
            'Teknik Kelautan',
            'Informatika'
        )
    """)
