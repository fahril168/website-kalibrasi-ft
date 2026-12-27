from app.core.config import settings
from app.core.database import SessionLocal
from app.core.security import hasher
from app.models import Author, Book, BookCopy, Category, Permission, Role, StudyProgram, User, Setting

PRODI = ["Teknik Sipil", "Teknik Lingkungan dan Rekayasa Infrastruktur", "Teknik Arsitektur",
         "Teknik Elektro", "Teknik Mesin", "Teknik Kelautan", "Informatika"]

CATEGORY_TYPES = [
    ("Buku Wajib Mata Kuliah", "Buku inti yang digunakan dalam kegiatan perkuliahan"),
    ("Buku Bacaan Umum", "Buku penunjang pengetahuan dan pembelajaran"),
    ("Buku Referensi", "Kamus, ensiklopedia, direktori, atlas, dan handbook"),
    ("Buku Muatan Lokal", "Buku yang berkaitan dengan karya atau kekhasan institusi"),
    ("Buku Fiksi", "Novel, cerpen, dan karya sastra"),
]

BOOKS_DATA = [
    ("Seni Memperbaiki Mesin", "Erlangga", 2021, "A-01"),
    ("Dasar-Dasar Teknik Sipil", "Gramedia", 2022, "B-02"),
    ("Arsitektur Modern di Indonesia", "UI Press", 2019, "C-01"),
    ("Jaringan Komputer dan Keamanan", "Informatika", 2023, "D-05"),
    ("Pembangkit Listrik Tenaga Surya", "Andi", 2020, "E-03"),
    ("Ekologi Lingkungan Pantai", "IPB Press", 2018, "F-02"),
    ("Manajemen Proyek Konstruksi", "Graha Ilmu", 2021, "A-04"),
    ("Pemrograman Python untuk Insinyur", "Elex Media", 2022, "D-01"),
    ("Mekanika Fluida Tingkat Lanjut", "Pearson", 2017, "G-01"),
    ("Desain Kapal Cepat", "ITS Press", 2021, "H-02"),
    ("Kalkulus untuk Teknik", "Salemba Empat", 2019, "S-01"),
    ("Statistika Penelitian", "Alfabeta", 2020, "S-02"),
    ("Kecerdasan Buatan Terapan", "Deepublish", 2024, "D-07"),
    ("Material Komposit", "Erlangga", 2021, "M-01"),
    ("Hidrologi dan Drainase", "Teknik UGM", 2018, "B-05"),
    ("Etika Profesi Insinyur", "Sinar Grafika", 2022, "K-01"),
    ("Termodinamika Teknik", "McGraw Hill", 2016, "E-01"),
    ("Pengolahan Limbah Industri", "Penerbit ITB", 2023, "F-04"),
    ("Analisis Struktur Jembatan", "Graha Ilmu", 2020, "B-01"),
    ("Basis Data untuk Informatika", "Informatika", 2021, "D-03"),
]

with SessionLocal() as db:
    if db.query(Role).count():
        print("Data awal sudah ada")
        raise SystemExit(0)

    # Basic Entities
    program_codes = {
        "Teknik Sipil": "E1A1",
        "Teknik Lingkungan dan Rekayasa Infrastruktur": "E1F1",
        "Teknik Arsitektur": "E1B1",
        "Teknik Elektro": "E1D1",
        "Teknik Mesin": "E1C1",
        "Teknik Kelautan": "E1G1",
        "Informatika": "E1E1",
    }
    prodis = []
    for name in PRODI:
        existing_prodi = db.query(StudyProgram).filter(StudyProgram.code == program_codes[name]).first()
        if existing_prodi is None:
            existing_prodi = StudyProgram(
                name=name,
                code=program_codes[name],
                degree="S1",
                faculty="Fakultas Teknik",
            )
            db.add(existing_prodi)
        prodis.append(existing_prodi)
    db.flush()

    cats = []
    for name, description in CATEGORY_TYPES:
        existing_cat = db.query(Category).filter(Category.name == name).first()
        if existing_cat is None:
            existing_cat = Category(name=name, description=description)
            db.add(existing_cat)
        cats.append(existing_cat)
    db.flush()

    # Settings
    seed_settings = [
        ("library_name", "Perpustakaan Fakultas Teknik UHO", "Nama institusi"),
        ("loan_limit_days", "14", "Durasi pinjam (hari)"),
        ("loan_limit_count", "3", "Maksimal buku dipinjam"),
        ("renewal_extension_days", "7", "Perpanjangan peminjaman (hari)"),
        ("renewal_limit", "1", "Maksimal perpanjangan"),
        ("fine_per_day", "0", "Denda per hari (0 = nonaktif)"),
        ("clearance_letter_header", "FAKULTAS TEKNIK", "Kop surat bebas pustaka"),
        ("clearance_official_title", "Koordinator Ruang Baca Fakultas Teknik", "Jabatan pejabat surat bebas pustaka"),
        ("clearance_official_name", "Wisdha Ahdiani, S.T., M.Sc", "Nama pejabat surat bebas pustaka"),
        ("clearance_official_nip", "", "NIP pejabat surat bebas pustaka"),
        ("clearance_letter_number_format", "{sequence}/UN29.10.1.1.1/KP/{year}", "Format nomor surat bebas pustaka"),
        ("clearance_public_base_url", "http://localhost:5173", "URL frontend untuk QR surat"),
        ("institution_name", "Universitas Halu Oleo - Fakultas Teknik", "Nama institusi"),
        ("library_email", "", "Email resmi perpustakaan"),
        ("library_address", "", "Alamat layanan perpustakaan"),
        ("max_upload_mb", "50", "Batas ukuran unggahan PDF (MB)"),
        ("due_reminder_days", "2", "Pengingat jatuh tempo (hari)"),
        ("email_notifications", "0", "Notifikasi email otomatis"),
        ("qr_signature_enabled", "1", "Tanda tangan QR pada surat bebas pustaka"),
    ]
    for key, value, description in seed_settings:
        if db.query(Setting).filter(Setting.key == key).first() is None:
            db.add(Setting(key=key, value=value, description=description))

    # Roles & Users
    role_map = {}
    for r in ["mahasiswa", "pustakawan", "admin", "pimpinan"]:
        role = Role(name=r)
        db.add(role)
        role_map[r] = role
    db.flush()
    permission_codes = [
        "users.manage", "roles.manage", "study_programs.manage", "master_data.manage",
        "audit.view", "settings.manage", "dashboard.view",
    ]
    existing_perms = {
        p.code: p
        for p in db.query(Permission).filter(Permission.code.in_(permission_codes)).all()
    }
    permissions = []
    for code in permission_codes:
        perm = existing_perms.get(code)
        if perm is None:
            perm = Permission(code=code)
            db.add(perm)
        permissions.append(perm)
    db.flush()
    role_map["admin"].permissions = permissions
    role_map["pimpinan"].permissions = [next(p for p in permissions if p.code == "dashboard.view")]

    accounts = [
        ("mahasiswa", "Raka Pratama Wijaya", "E1E100001", prodis[4],
         "0812-4567-8910", "Jl. HEA Mokodompit No. 42, Kendari"),
        ("pustakawan", "Siti Rahmawati, S.IP.", None, None,
         "+62 813-9001-2233", "Jl. Prof. Dr. A. Wahid, Kendari"),
        ("admin", "Budi Santoso, S.Kom.", None, None,
         "+62 813-5540-2211", "Jl. HEA Mokodompit No. 10, Kendari"),
        ("pimpinan", "Dr. Ir. Ahmad Fauzi, M.T.", None, None,
         "+62 812-7001-8899", "Jl. S. Parman No. 5, Kendari"),
    ]
    for role_name, name, nim, program, phone, address in accounts:
        db.add(User(name=name, email=f"{role_name}@example.com", role=role_map[role_name],
                    password_hash=hasher.hash(settings.seed_password),
                    student_number=nim, study_program_id=program.id if program else None,
                    phone=phone, address=address))

    # Books
    authors = [Author(name=f"Penulis {i}") for i in range(1, 11)]
    db.add_all(authors)
    db.flush()

    for i, (title, pub, year, shelf) in enumerate(BOOKS_DATA):
        cat = cats[i % len(cats)]
        prodi = prodis[i % len(prodis)]
        book = Book(
            title=title, publisher=pub, publication_year=year,
            isbn=f"978-602-{i:05d}-0", category_id=cat.id,
            study_program_id=prodi.id,
            shelf_location=shelf, description=f"Deskripsi untuk buku {title}."
        )
        book.authors = [authors[i % len(authors)]]
        db.add(book)
        db.flush()

        # Copies: some available, some damaged, one book out of stock
        num_copies = 0 if i == 0 else 2 + (i % 4)
        for j in range(num_copies):
            status = "available"
            if j == 0 and i % 5 == 0: status = "damaged"
            db.add(BookCopy(
                book_id=book.id,
                accession_number=f"{year}{i:03d}{j:02d}",
                condition="good" if status == "available" else "damaged",
                availability_status=status
            ))

    db.commit()
    print("Seed data selesai")
