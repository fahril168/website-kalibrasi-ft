"""add cancelled clearance status

Revision ID: q1r2s3t4u5v6
Revises: o0p1q2r3s4t5
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "q1r2s3t4u5v6"
down_revision: Union[str, Sequence[str], None] = "o0p1q2r3s4t5"
branch_labels = None
depends_on = None

_OLD = "status IN ('Draft', 'Submitted', 'Under Verification', 'Revision Required', 'Approved', 'Rejected', 'Issued')"
_NEW = "status IN ('Draft', 'Submitted', 'Under Verification', 'Revision Required', 'Approved', 'Rejected', 'Issued', 'Cancelled')"


def _set_setting(key: str, value: str, description: str) -> None:
    bind = op.get_bind()
    bind.execute(sa.text("UPDATE settings SET value = :value WHERE `key` = :key"),
                 {"key": key, "value": value})
    bind.execute(
        sa.text("INSERT INTO settings (`key`, value, description) "
                "SELECT :key, :value, :description FROM DUAL "
                "WHERE NOT EXISTS (SELECT 1 FROM settings WHERE `key` = :key)"),
        {"key": key, "value": value, "description": description},
    )


def upgrade() -> None:
    op.drop_constraint("ck_clearances_status", "clearances", type_="check")
    op.create_check_constraint("ck_clearances_status", "clearances", _NEW)
    _set_setting("clearance_letter_header", "FAKULTAS TEKNIK", "Kop surat bebas pustaka")
    _set_setting("clearance_official_title", "Koordinator Ruang Baca Fakultas Teknik", "Jabatan pejabat surat bebas pustaka")
    _set_setting("clearance_official_name", "Wisdha Ahdiani, S.T., M.Sc", "Nama pejabat surat bebas pustaka")
    _set_setting("clearance_official_nip", "", "NIP pejabat surat bebas pustaka")
    _set_setting("clearance_letter_number_format", "{sequence}/UN29.10.1.1.1/KP/{year}", "Format nomor surat bebas pustaka")


def downgrade() -> None:
    op.execute(sa.text("UPDATE clearances SET status = 'Rejected' WHERE status = 'Cancelled'"))
    op.drop_constraint("ck_clearances_status", "clearances", type_="check")
    op.create_check_constraint("ck_clearances_status", "clearances", _OLD)
