# Panduan Deploy Tahap 10

## HTTPS
- Jalankan FastAPI di belakang reverse proxy HTTPS (Nginx/Caddy/IIS).
- Alihkan HTTP ke HTTPS dan aktifkan HSTS setelah sertifikat tervalidasi.
- Konfigurasi CORS hanya untuk origin HTTPS produksi.
- Jangan sajikan `backend/private_documents`, `backend/uploads`, atau direktori backup melalui static file/web root.

## Database
- Gunakan akun MySQL aplikasi dengan privilege minimum.
- Backup harian: `mysqldump --single-transaction --routines --triggers kalibrasi_ft`.
- Simpan backup terenkripsi di lokasi terpisah dan uji restore berkala.
- Pertahankan minimal satu backup sebelum setiap `alembic upgrade head`.

## Uploads
- Backup `backend/private_documents` dan `backend/uploads` bersamaan dengan database.
- Gunakan volume/persistent disk; jangan hanya menyimpan berkas pada filesystem container sementara.
- Batasi ukuran berkas dan jalankan antivirus/pemeriksaan MIME sesuai kebijakan organisasi.

## Operasi
- Jalankan `alembic upgrade head` sebelum menyalakan worker aplikasi baru.
- Jalankan lebih dari satu worker hanya dengan shared database dan penyimpanan uploads yang sama.
- Rate limit login disimpan pada tabel `login_attempts` sehingga bertahan melewati restart aplikasi.
