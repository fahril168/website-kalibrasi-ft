# KALIBRASI FT

## Backend
Buat database: `CREATE DATABASE kalibrasi_ft; CREATE DATABASE kalibrasi_ft_test;`

    cd backend
    python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
    pip install -r requirements.txt
    cp .env.example .env                                # isi password MySQL & SECRET_KEY
    alembic upgrade head
    python seed.py
    uvicorn app.main:app --reload

`SECRET_KEY` wajib minimal 32 karakter dan bukan nilai contoh; aplikasi menolak start jika tidak memenuhi.
Seed backend menyediakan 7 program studi/kategori, pengaturan awal, dan 20 buku
contoh, termasuk satu judul tanpa eksemplar.

Dokumentasi API: http://localhost:8000/docs

### Katalog buku

- `GET /api/v1/books` mendukung pencarian `q`, filter kategori/program studi/tahun,
  sorting (`newest`, `oldest`, `title`), dan pagination (`page`, `limit`).
- `GET /api/v1/books/autocomplete`, `GET /api/v1/books/{id}`, dan
  `GET /api/v1/books/{id}/related` menyediakan saran, detail, dan koleksi terkait.
- `GET /api/v1/categories` dan `GET /api/v1/books/{id}/copies` menyediakan data
  kategori dan eksemplar.
- Perubahan buku, kategori, sampul, dan eksemplar hanya untuk admin/pustakawan
  dan dicatat ke audit log. Sampul disimpan sebagai URL gambar.
- Status tersedia dihitung dari status eksemplar, bukan kolom stok tersimpan;
  buku tanpa eksemplar tetap muncul sebagai **Tidak tersedia**.

### Koleksi digital dan repositori

- `GET /api/v1/digital-collections` dan `GET /api/v1/repositories` menyediakan
  pencarian metadata, filter program studi/jenis/tahun/akses, dan pagination.
  Detail dapat dibuka lewat `/{id}` pada masing-masing endpoint.
- Pustakawan/admin dapat membuat, mengubah, dan mengarsipkan koleksi digital
  serta karya ilmiah. Perubahan administratif dicatat pada `audit_logs`;
  pemeriksaan akses, preview, download, dan penolakan dicatat pada `access_logs`.
- Tingkat akses digital: `public`, `restricted`, `external`, `metadata_only`.
  Repositori memakai `full_access`, `restricted`, `abstract_only`, dan
  `metadata_only`. `restricted` memerlukan sesi pengguna warga Fakultas Teknik.
  NIM tidak disertakan pada respons repositori untuk tamu.
- PDF diunggah melalui `POST /api/v1/digital-collections/{id}/file` atau
  `POST /api/v1/repositories/{id}/file`, dengan multipart field `file`.
  Backend memvalidasi MIME, ekstensi, signature PDF, dan batas ukuran.
  Berkas disimpan di `DOCUMENT_STORAGE_DIR` (default
  `backend/private_documents`), tidak disajikan sebagai static file, dan hanya
  dikirim melalui endpoint berizin `GET .../{id}/file?inline=true`.
- Ukuran maksimum dapat diubah melalui `MAX_DOCUMENT_SIZE_BYTES` (default 50
  MiB). Jangan arahkan penyimpanan dokumen ke direktori yang disajikan web server.

## Tes

    cd backend
    python -m pytest -q

Tes memakai database `kalibrasi_ft_test` (dibuat otomatis bila belum ada) dan menjalankan migrasi Alembic. Atur `TEST_DATABASE_URL` bila kredensial MySQL berbeda dari `DATABASE_URL`.

## Frontend

    cd frontend
    npm install
    cp .env.example .env
    npm run dev

## Akun contoh
mahasiswa@ / pustakawan@ / admin@ / pimpinan@example.com, password dummy: `password`.

## Deploy Tahap 10

Lihat [Panduan Deploy](docs/STAGE10_DEPLOY.md): HTTPS, backup database/uploads, dan operasi Alembic.
