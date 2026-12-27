"""add system setting keys

Revision ID: l7m8n9o0p1q2
Revises: k6l7m8n9o0p1
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "l7m8n9o0p1q2"
down_revision: Union[str, Sequence[str], None] = "k6l7m8n9o0p1"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(sa.text(
        "INSERT IGNORE INTO settings (`key`, `value`, `description`) VALUES "
        "('institution_name','Universitas Halu Oleo - Fakultas Teknik','Nama institusi'),"
        "('library_email','','Email resmi perpustakaan'),"
        "('library_address','','Alamat layanan perpustakaan'),"
        "('max_upload_mb','50','Batas ukuran unggahan PDF (MB)'),"
        "('due_reminder_days','2','Pengingat jatuh tempo (hari)'),"
        "('email_notifications','0','Notifikasi email otomatis'),"
        "('qr_signature_enabled','1','Tanda tangan QR pada surat bebas pustaka')"
    ))


def downgrade() -> None:
    op.execute(sa.text(
        "DELETE FROM settings WHERE `key` IN "
        "('institution_name','library_email','library_address','max_upload_mb','due_reminder_days','email_notifications','qr_signature_enabled')"
    ))
