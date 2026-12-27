import io
import secrets
import uuid
from datetime import datetime
from decimal import Decimal
from pathlib import Path

try:
    import qrcode
except ModuleNotFoundError:
    qrcode = None
try:
    from reportlab.lib.pagesizes import A4
except ModuleNotFoundError:
    A4 = None
try:
    from reportlab.pdfgen import canvas
except ModuleNotFoundError:
    canvas = None
try:
    from reportlab.lib.utils import ImageReader
except ModuleNotFoundError:
    ImageReader = None
try:
    from reportlab.pdfbase.pdfmetrics import stringWidth
except ModuleNotFoundError:
    stringWidth = None
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from fastapi import HTTPException

from ..models import Clearance, Loan, Role, Setting, User


def makassar_now() -> datetime:
    from datetime import timedelta
    return datetime.utcnow() + timedelta(hours=8)


def setting(db: Session, key: str, default: str) -> str:
    row = db.scalar(select(Setting).where(Setting.key == key))
    return row.value if row and row.value else default


def obligations(db: Session, user_id: int) -> list[str]:
    blockers: list[str] = []
    active = db.scalars(
        select(Loan).where(
            Loan.user_id == user_id,
            Loan.status.in_(["Pending", "Approved", "Ready for Pickup", "Borrowed", "Overdue"]),
        )
    ).all()
    if active:
        blockers.append("Peminjaman aktif masih ada")
    unpaid_fines = db.scalars(
        select(Loan).where(
            Loan.user_id == user_id,
            Loan.fine_paid.is_(False),
            Loan.fine_amount.is_not(None),
            Loan.fine_amount > Decimal("0"),
        )
    ).all()
    if unpaid_fines:
        blockers.append("Tunggakan denda masih ada")
    return blockers


def submit(db: Session, clearance: Clearance) -> Clearance:
    if clearance.status not in ("Draft", "Revision Required"):
        raise HTTPException(409, "Pengajuan tidak dapat dikirim pada status ini")
    clearance.status = "Submitted"
    clearance.submitted_at = makassar_now()
    db.commit()
    return clearance


def verify(db: Session, clearance: Clearance, revision: str | None = None) -> Clearance:
    if clearance.status not in ("Submitted", "Under Verification"):
        raise HTTPException(409, "Transisi verifikasi tidak sah")
    blockers = obligations(db, clearance.user_id)
    clearance.status = "Revision Required" if revision or blockers else "Under Verification"
    clearance.notes = revision or ("\n".join(blockers) if blockers else clearance.notes)
    clearance.verified_at = makassar_now()
    db.commit()
    return clearance


def approve(db: Session, clearance: Clearance) -> Clearance:
    blockers = obligations(db, clearance.user_id)
    if blockers:
        raise HTTPException(409, "; ".join(blockers))
    if clearance.status != "Under Verification":
        raise HTTPException(409, "Pengajuan harus diverifikasi terlebih dahulu sebelum disetujui")
    clearance.status = "Approved"
    clearance.verified_at = makassar_now()
    db.commit()
    return clearance


def reject(db: Session, clearance: Clearance, notes: str | None = None) -> Clearance:
    if clearance.status not in ("Submitted", "Under Verification", "Revision Required"):
        raise HTTPException(409, "Transisi penolakan tidak sah")
    clearance.status = "Rejected"
    clearance.notes = notes or clearance.notes
    db.commit()
    return clearance


def cancel(db: Session, clearance: Clearance, notes: str | None = None) -> Clearance:
    if clearance.status not in ("Submitted", "Under Verification", "Revision Required", "Approved", "Issued"):
        raise HTTPException(409, "Pengajuan pada status ini tidak dapat dibatalkan")
    clearance.status = "Cancelled"
    clearance.notes = notes or clearance.notes
    db.commit()
    return clearance


def _indo_date(dt: datetime) -> str:
    months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"]
    return f"{dt.day} {months[dt.month - 1]} {dt.year}"


def letter_number_exists(db: Session, number: str) -> bool:
    return db.scalar(select(Clearance.id).where(Clearance.letter_number == number).limit(1)) is not None


def letter_number(db: Session) -> str:
    year = makassar_now().year
    count = db.scalar(select(func.count(Clearance.id)).where(Clearance.status == "Issued")) or 0
    used = set(db.scalars(select(Clearance.letter_number).where(Clearance.letter_number.is_not(None))).all())
    template = setting(db, "clearance_letter_number_format", "{sequence}/UN29.10.1.1.1/KP/{year}")
    seq = count + 1
    while True:
        number = template.replace("{year}", str(year)).replace("{sequence}", str(seq).zfill(3))
        if number not in used:
            return number
        seq += 1


def normalize_letter_number(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    if len(cleaned) > 100 or any(ch.isspace() or ord(ch) < 32 for ch in cleaned):
        raise HTTPException(400, "Nomor surat tidak valid")
    return cleaned


def safe_letter_filename(number: str | None) -> str:
    cleaned = "".join(ch if ch.isalnum() or ch in ".-_" else "-" for ch in (number or "")).strip("-.")
    return cleaned or "surat"


def generate_letter(db: Session, clearance: Clearance, number: str | None = None) -> tuple[Path, str, str]:
    if clearance.status != "Approved":
        raise HTTPException(409, "Surat hanya dapat diterbitkan untuk pengajuan Approved")
    blockers = obligations(db, clearance.user_id)
    if blockers:
        raise HTTPException(409, "; ".join(blockers))

    number = normalize_letter_number(number) or letter_number(db)
    code = secrets.token_urlsafe(24).replace("-", "").replace("_", "")[:32]
    base_url = setting(db, "clearance_public_base_url", "http://localhost:5173").rstrip("/")
    verify_url = f"{base_url}/verifikasi-surat/{code}"

    if qrcode is None or canvas is None or A4 is None or ImageReader is None:
        raise HTTPException(503, "Generator surat bebas pustaka belum tersedia")

    qr = qrcode.make(verify_url)
    qr_buffer = io.BytesIO()
    qr.save(qr_buffer, format="PNG")
    qr_buffer.seek(0)

    storage = Path(__file__).resolve().parents[2] / "uploads" / "clearance_letters"
    storage.mkdir(parents=True, exist_ok=True)
    key = uuid.uuid4().hex
    path = storage / f"{key}.pdf"

    # Tata letak mengikuti backend/templates/bebas_pustaka.html (A4, margin 1.8cm x 2cm, 1px = 0.75pt).
    px = 0.75
    pdf = canvas.Canvas(str(path), pagesize=A4)
    width, height = A4
    left = 2 * 28.3465
    right = width - left
    content_w = right - left
    top = height - 1.8 * 28.3465

    def text_width(text: str, font: str, size: float) -> float:
        return stringWidth(text, font, size) if stringWidth else len(text) * size * 0.5

    def draw_line(text: str, x: float, cursor: float, font: str = "Times-Roman", size: float = 11,
                  leading: float = 1.45, center: float | None = None, underline: bool = False) -> float:
        pdf.setFont(font, size)
        baseline = cursor - size * 0.85
        if center is not None:
            pdf.drawCentredString(center, baseline, text)
            start = center - text_width(text, font, size) / 2
        else:
            pdf.drawString(x, baseline, text)
            start = x
        if underline:
            pdf.setLineWidth(0.75)
            pdf.line(start, baseline - 2, start + text_width(text, font, size), baseline - 2)
        return cursor - size * leading

    def draw_wrapped(text: str, cursor: float, max_width: float, leading: float = 15.95) -> float:
        words = text.split()
        lines: list[str] = []
        current = ""
        for word in words:
            candidate = f"{current} {word}".strip()
            if text_width(candidate, "Times-Roman", 11) <= max_width:
                current = candidate
            else:
                if current:
                    lines.append(current)
                current = word
        if current:
            lines.append(current)
        for line in lines:
            cursor = draw_line(line, left, cursor, leading=leading / 11)
        return cursor

    # Kop surat: logo 78x82px di kiri, identitas terpusat pada kolom sisanya.
    logo_path = Path(__file__).resolve().parents[3] / "frontend" / "public" / "uho-logo.png"
    logo_w, logo_h = 78 * px, 82 * px
    if logo_path.exists():
        pdf.drawImage(str(logo_path), left + 4 * px, top - 3 * px - logo_h,
                      width=logo_w, height=logo_h, preserveAspectRatio=True, mask="auto")

    pdf.setFillColorRGB(0, 0, 0)
    institution_center = left + 90 * px + (content_w - 90 * px) / 2
    c = top - 3 * px
    c = draw_line("KEMENTERIAN PENDIDIKAN TINGGI, SAINS,", left, c, leading=1.15, center=institution_center)
    c = draw_line("DAN TEKNOLOGI", left, c, leading=1.15, center=institution_center)
    c -= 4 * px
    c = draw_line("UNIVERSITAS HALU OLEO", left, c, size=13, leading=1.15, center=institution_center)
    c -= 2 * px
    faculty = setting(db, "clearance_letter_header", "FAKULTAS TEKNIK")
    c = draw_line(faculty, left, c, font="Times-Bold", size=13, leading=1.15, center=institution_center)
    c -= 6 * px
    for address_line in (
        "Kampus Hijau Bumi Tridharma Anduonohu, Jalan H.E.A. Mokodompit",
        "Telepon/Fax (0401) 3195287 Kendari 93232",
        "Laman http://www.eng.uho.ac.id",
    ):
        c = draw_line(address_line, left, c, size=8, leading=1.2, center=institution_center)
    letterhead_bottom = min(c, top - 3 * px - logo_h - 3 * px)

    pdf.setLineWidth(2 * px)
    rule_y = letterhead_bottom - 8 * px
    pdf.line(left, rule_y, right, rule_y)
    c = rule_y - 18 * px

    c -= 12 * px
    c = draw_line("KETERANGAN BEBAS PUSTAKA", left, c, font="Times-Bold", size=14, center=width / 2, underline=True)
    c = draw_line(f"No : {number}", left, c, font="Times-Bold", size=11, center=width / 2)
    c -= 18 * px

    c = draw_line("Yang bertanda tangan di bawah ini, menyatakan bahwa :", left, c)
    c -= 11

    table_x = left + 8 * px
    rows = [
        ("Nama", clearance.user.name),
        ("Stambuk", clearance.user.student_number or "-"),
        ("Jurusan / Prog. Studi", clearance.user.study_program.name if clearance.user.study_program else "-"),
        ("Alamat", clearance.user.address or "-"),
    ]
    for label, value in rows:
        pdf.setFont("Times-Roman", 11)
        baseline = c - 11 * 0.85 - 1 * px
        pdf.drawString(table_x + 3 * px, baseline, label)
        pdf.drawString(table_x + 130 * px + 3 * px, baseline, ":")
        pdf.drawString(table_x + 140 * px + 3 * px, baseline, str(value))
        c -= 15.95
    c -= 11

    c = draw_wrapped(
        "Telah bebas dari semua masalah koleksi / inventaris yang berhubungan dengan Perpustakaan Fakultas Teknik dan yang bersangkutan dapat mengikuti ujian proyek akhir.",
        c,
        content_w,
    )
    c -= 11
    c = draw_wrapped(
        "Demikian surat keterangan ini diberikan untuk digunakan sebagaimana mestinya.",
        c,
        content_w,
    )

    c -= 14 * px
    official_title = setting(db, "clearance_official_title", "Koordinator Ruang Baca Fakultas Teknik")
    # Penandatangan adalah pustakawan (Koordinator Ruang Baca); nama & NIP diambil dari akunnya.
    pustakawan = db.scalar(
        select(User).join(Role).where(Role.name == "pustakawan", User.is_active.is_(True)).order_by(User.id).limit(1)
    )
    official_name = pustakawan.name if pustakawan else setting(db, "clearance_official_name", "Wisdha Ahdiani, S.T., M.Sc")
    official_nip = setting(db, "clearance_official_nip", "") or (pustakawan.student_number or "" if pustakawan else "")
    sig_x = left + 0.52 * content_w
    c = draw_line(f"Kendari, {_indo_date(makassar_now())}", sig_x, c)
    c = draw_line(f"{official_title},", sig_x, c)
    qr_size = 80 * px
    pdf.drawImage(ImageReader(qr_buffer), sig_x, c - qr_size, width=qr_size, height=qr_size,
                  preserveAspectRatio=True, mask="auto")
    c -= qr_size
    c = draw_line("Ditandatangani secara elektronik", sig_x, c, font="Times-Italic", size=8)
    c = draw_line(str(official_name), sig_x, c, font="Times-Bold", size=11, underline=True)
    if official_nip:
        c = draw_line(f"NIP.{official_nip}", sig_x, c, font="Times-Bold", size=11)
    pdf.save()

    return path, number, code
