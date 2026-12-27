# Aturan Proyek KALIBRASI FT

## Sumber kebenaran (urutan jika bertentangan)
1. Bagian "Keputusan" di file ini.
2. docs/PRD.md: fitur, aturan bisnis, API.
3. design_kalibrasi_ft/kalibrasi_ft_design_system.md: warna, font, jarak.
4. design_kalibrasi_ft/<layar>/code.html: tata letak dan teks UI.
docs/*.pdf juga memuat SIMPUL FT. Itu aplikasi lain, jangan dibangun.

## Keputusan (bawaan, ubah di sini bila perpustakaan memutuskan lain)
- Durasi pinjam 14 hari, maksimal 3 buku. Dibaca dari tabel settings, bukan hardcode. Teks "7 hari" di desain detail buku diabaikan.
- Perpanjangan: 1 kali, +7 hari, ditolak jika sudah terlambat.
- Denda: nilai dari settings, bawaan 0 (nonaktif) sampai ada kebijakan resmi.
- Program studi dari tabel study_programs (7 sesuai PRD), bukan dari teks desain.
- Di luar cakupan: integrasi SIAKAD, OTP/2FA, email, SSO.
- Reset password dilakukan admin. Halaman lupa password hanya menampilkan petunjuk menghubungi admin.
- Jumlah pengunjung: diinput manual oleh pustakawan per tanggal.
- Semua nama, NIM, angka, dan nomor surat di desain adalah data contoh. Jangan hardcode.

## Menu (satu sumber: src/routes/menu.js)
- Mahasiswa: Dashboard, Cari Referensi, Koleksi Digital, Repositori, Peminjaman Saya, Riwayat Peminjaman, Bebas Pustaka, Konsultasi Pustakawan, Notifikasi, Profil.
- Pustakawan: Dashboard, Manajemen Buku, Manajemen Eksemplar, Kategori Koleksi, Koleksi Digital, Repositori, Peminjaman Masuk, Pengembalian, Riwayat Transaksi, Bebas Pustaka, Penerbitan Surat, Konsultasi Masuk, Notifikasi, Laporan.
- Admin: Dashboard Admin, Manajemen Pengguna, Role & Permission, Program Studi, Master Data, Audit Log, Pengaturan Sistem, Profil Admin.
- Pimpinan: Executive Dashboard, Analitik Koleksi, Analitik Peminjaman, Analitik Digital, Analitik Bebas Pustaka, Kepuasan Pengguna.
Sidebar di code.html tidak konsisten. Abaikan, pakai daftar ini.

## Teknik
- Stack tetap: React 18 + Vite + Tailwind 4, React Router, Axios, TanStack Query, Recharts, lucide-react; FastAPI, SQLAlchemy 2, Alembic, MySQL 8. Library lain: minta izin dulu.
- Backend: app/{models,schemas,routers,services}. Logika bisnis di services. Semua daftar berpaginasi.
- Setiap endpoint privat memakai require_role (atau permission) dan memeriksa kepemilikan data.
- Perubahan stok/status dalam satu transaksi dengan SELECT ... FOR UPDATE.
- Perubahan skema hanya lewat migrasi Alembic baru. Migrasi lama jangan diubah.
- File unggahan di backend/uploads (di luar folder publik), cek MIME, isi, dan ukuran; unduh hanya lewat endpoint berizin.
- Frontend: komponen dipakai ulang di components/ui. Setiap halaman punya keadaan memuat, kosong, dan gagal; responsif.
- code.html memakai CDN dan tautan rusak: tulis ulang sebagai komponen React, jangan salin mentah.
- Teks UI Bahasa Indonesia. Nama kode Bahasa Inggris.

## Hemat token
- Kerjakan HANYA tahap yang diminta. Jangan menyentuh tahap lain.
- Baca hanya bagian PRD dan folder desain yang disebut di prompt. Dari code.html baca elemen <main> saja. screen.png dibuka hanya bila tata letak tidak jelas. Jangan buka folder images/.
- Jangan refactor, menambah fitur, atau membuat dokumentasi yang tidak diminta.
- Jangan cetak ulang isi file di jawaban. Edit bagian yang berubah saja.
- Jika ada hal yang belum diputuskan dan berdampak pada data atau hak akses, tanyakan satu kali sebelum mengerjakan.

## Definisi selesai (semua tahap)
1. `pytest` lulus, termasuk uji akses ditolak (401/403) untuk endpoint baru.
2. `alembic upgrade head` berhasil di MySQL; `alembic check` bersih.
3. `npm run build` berhasil.
4. Laporan akhir maksimal 15 baris: yang dibuat, hasil uji (keluaran nyata), yang belum, asumsi.
Jangan menyatakan selesai untuk sesuatu yang belum dijalankan.
