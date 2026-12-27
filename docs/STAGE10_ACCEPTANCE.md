# Tahap 10 - Tabel Kriteria PRD Bagian 12

| # | Kriteria | Status | Bukti |
|---|---|---|---|
| 1 | Login dan akses sesuai role | Lulus | `tests/test_auth_api.py`; suite autentikasi dan role |
| 2 | Mahasiswa dapat mencari referensi | Lulus | `tests/test_books_api.py` |
| 3 | Metadata dan ketersediaan buku | Lulus | `tests/test_books_api.py` |
| 4 | Pustakawan tambah/ubah/arsip koleksi | Lulus | `tests/test_books_api.py`; endpoint CRUD dan arsip |
| 5 | Akses koleksi digital sesuai hak | Lulus | `tests/test_digital_api.py` |
| 6 | Repositori dicari berdasarkan metadata | Lulus | `tests/test_digital_api.py` |
| 7 | Mahasiswa mengajukan peminjaman | Lulus | `tests/test_loans_api.py` |
| 8 | Petugas memverifikasi peminjaman | Lulus | `tests/test_loans_api.py` |
| 9 | Pengembalian dicatat dan stok diperbarui | Lulus | `tests/test_loans_api.py` |
| 10 | Riwayat transaksi mahasiswa | Lulus | endpoint `/api/v1/loans/my` dan suite Tahap 5 |
| 11 | Mahasiswa mengajukan bebas pustaka | Lulus | `tests/test_clearances_api.py` |
| 12 | Petugas verifikasi dan terbit surat | Lulus | `tests/test_clearances_api.py` |
| 13 | Surat memiliki kode verifikasi | Lulus | `tests/test_clearances_api.py`; PDF/QR ReportLab-qrcode |
| 14 | Mahasiswa konsultasi pustakawan | Lulus | `tests/test_stage7_api.py` |
| 15 | Notifikasi layanan | Lulus | `tests/test_stage7_api.py`; endpoint notification dan dedupe |
| 16 | Pimpinan melihat statistik | Lulus | `tests/test_stage9_api.py`; dashboard agregat |
| 17 | Pembatasan hak akses dan audit administratif | Lulus | `tests/test_stage8_api.py`; audit log dan permission runtime |

Catatan: checklist ini merupakan bukti API/tes otomatis pada database MySQL test. Uji browser end-to-end per role belum dijalankan pada lingkungan ini; frontend smoke test terpisah perlu dijalankan dengan API aktif.
