# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# KALIBRASI FT
### Katalog Literasi, Referensi Akademik, dan Sistem Informasi Layanan Perpustakaan

| Informasi | Detail |
|---|---|
| Nama produk | KALIBRASI FT |
| Jenis produk | Web-based Library Management & Academic Reference Platform |
| Versi dokumen | 1.0 |
| Status | Initial Product Requirements |
| Target pengguna | Mahasiswa, pustakawan, admin, pimpinan fakultas |
| Frontend | React.js + Tailwind CSS |
| Backend | Python + FastAPI |
| Database | MySQL |
| API Architecture | REST API |
| Bahasa antarmuka | Bahasa Indonesia |

---

# 1. PRODUCT OVERVIEW

## 1.1 Latar Belakang

KALIBRASI FT merupakan platform layanan perpustakaan digital Fakultas Teknik yang dirancang untuk mengintegrasikan pengelolaan koleksi perpustakaan, pencarian referensi akademik, repositori karya ilmiah, administrasi peminjaman buku, serta pengurusan surat keterangan bebas pustaka dalam satu sistem.

Sistem ini bertujuan mengurangi ketergantungan terhadap proses pelayanan manual, meningkatkan aksesibilitas informasi akademik, dan memberikan kemudahan bagi mahasiswa dalam memanfaatkan layanan perpustakaan.

KALIBRASI FT tidak hanya berfungsi sebagai katalog buku, tetapi juga sebagai pusat layanan informasi dan administrasi perpustakaan yang dapat diakses melalui satu platform.

## 1.2 Visi Produk

Menjadi platform layanan perpustakaan digital Fakultas Teknik yang terintegrasi, informatif, mudah digunakan, dan mendukung ekosistem akademik berbasis teknologi.

## 1.3 Tujuan Produk

1. Mempermudah mahasiswa menemukan referensi akademik berdasarkan judul, penulis, ISBN, tahun terbit, dan bidang ilmu.
2. Meningkatkan akses terhadap koleksi digital perpustakaan.
3. Menyediakan repositori karya ilmiah mahasiswa dan dosen.
4. Mendigitalisasi proses peminjaman dan pengembalian buku.
5. Mempermudah pengurusan surat keterangan bebas pustaka.
6. Menyediakan komunikasi antara mahasiswa dan pustakawan.
7. Memberikan notifikasi terkait aktivitas layanan perpustakaan.
8. Menyediakan dashboard monitoring untuk pengelola dan pimpinan fakultas.

## 1.4 Target Pengguna

- Mahasiswa Fakultas Teknik.
- Pustakawan atau petugas perpustakaan.
- Administrator sistem.
- Pengelola perpustakaan.
- Pimpinan fakultas.

---

# 2. SCOPE OF PRODUCT

## 2.1 Modul Utama

Sistem dibagi menjadi tiga kelompok layanan.

**A. Layanan Referensi Akademik**
- Pencarian referensi.
- Katalog koleksi perpustakaan.
- Koleksi digital.
- Repositori karya ilmiah.

**B. Layanan Administrasi Perpustakaan**
- Pengajuan peminjaman buku.
- Pengembalian buku.
- Riwayat peminjaman.
- Pengajuan bebas pustaka.
- Penerbitan surat bebas pustaka.

**C. Layanan Pendukung dan Monitoring**
- Konsultasi pustakawan.
- Notifikasi.
- Dashboard monitoring perpustakaan.

## 2.2 Batasan Sistem

Versi awal sistem difokuskan pada pengelolaan perpustakaan Fakultas Teknik.

Sistem tidak secara otomatis:
- Menyediakan akses gratis terhadap semua jurnal eksternal.
- Mendistribusikan dokumen yang tidak memiliki izin akses.
- Menyetujui permohonan peminjaman tanpa proses konfirmasi petugas.
- Menerbitkan surat bebas pustaka sebelum kewajiban perpustakaan diverifikasi.
- Mengubah dokumen karya ilmiah yang memiliki pembatasan akses menjadi dokumen publik.

---

# 3. USER ROLES & ACCESS CONTROL

Sistem menggunakan Role-Based Access Control (RBAC) untuk mengatur akses berdasarkan tanggung jawab masing-masing pengguna.

## 3.1 Mahasiswa

Hak akses:
- Melihat dashboard mahasiswa.
- Mencari buku dan referensi.
- Melihat detail koleksi.
- Mengakses koleksi digital sesuai izin.
- Menelusuri repositori karya ilmiah.
- Mengajukan peminjaman buku.
- Melihat status peminjaman.
- Melihat riwayat pengembalian.
- Mengajukan surat bebas pustaka.
- Mengunggah dokumen persyaratan.
- Melakukan konsultasi pustakawan.
- Melihat notifikasi.
- Mengunduh surat bebas pustaka yang telah diterbitkan.

## 3.2 Pustakawan / Petugas

Hak akses:
- Mengelola data buku.
- Mengelola kategori dan klasifikasi koleksi.
- Mengelola stok buku.
- Mengelola koleksi digital.
- Mengelola repositori karya ilmiah.
- Memverifikasi permohonan peminjaman.
- Memproses pengembalian.
- Memeriksa keterlambatan.
- Memverifikasi pengajuan bebas pustaka.
- Menerbitkan surat bebas pustaka.
- Menjawab konsultasi mahasiswa.
- Mengelola notifikasi layanan.

## 3.3 Administrator

Hak akses:
- Mengelola akun pengguna.
- Mengelola role dan permission.
- Mengelola program studi.
- Mengelola konfigurasi sistem.
- Mengelola master data.
- Memantau seluruh aktivitas sistem.
- Mengelola audit log.

## 3.4 Pengelola / Pimpinan Fakultas

Hak akses:
- Melihat statistik perpustakaan.
- Melihat statistik peminjaman.
- Melihat jumlah koleksi.
- Melihat aktivitas layanan digital.
- Melihat jumlah pengajuan bebas pustaka.
- Melihat rata-rata waktu penerbitan surat.
- Melihat tingkat kepuasan pengguna.
- Melihat koleksi yang paling sering dicari.

Akses terhadap data pribadi mahasiswa dan dokumen terbatas harus mengikuti kewenangan yang diberikan.

---

# 4. FUNCTIONAL REQUIREMENTS

## FR-01 — AUTENTIKASI DAN MANAJEMEN AKUN

**Deskripsi:** Modul autentikasi digunakan untuk memastikan pengguna memiliki akses sesuai identitas dan perannya.

Fitur:
- Login menggunakan email atau NIM.
- Logout.
- Pengelolaan profil pengguna.
- Penggantian password.
- Validasi akun.
- Manajemen role pengguna.
- Pembatasan akses berdasarkan role.

Rekomendasi implementasi:
- JWT Access Token.
- Refresh Token.
- Password hashing menggunakan Argon2 atau bcrypt.
- Middleware autentikasi FastAPI.
- Dependency-based authorization.

Kriteria penerimaan:
- Pengguna yang belum login tidak dapat mengakses halaman privat.
- Mahasiswa tidak dapat membuka halaman administrasi pustakawan.
- Pengguna hanya dapat mengakses data sesuai kewenangannya.

## FR-02 — PENCARIAN REFERENSI

**Prioritas: P0 — Core Feature**

**Deskripsi:** Menyediakan mesin pencarian koleksi perpustakaan sebagai fitur utama KALIBRASI FT.

### Fitur pencarian

Pengguna dapat mencari berdasarkan:
- Judul buku.
- Nama penulis.
- Tahun terbit.
- Penerbit.
- ISBN.
- Kata kunci.
- Bidang ilmu.
- Program studi.

### Kategori koleksi

1. Teknik Sipil.
2. Teknik Lingkungan dan Rekayasa Infrastruktur.
3. Teknik Arsitektur.
4. Teknik Elektro.
5. Teknik Mesin.
6. Teknik Kelautan.
7. Informatika.

### Informasi hasil pencarian

Setiap hasil pencarian menampilkan:
- Sampul buku.
- Judul.
- Nama penulis.
- Tahun terbit.
- Penerbit.
- ISBN.
- Nomor rak.
- Jumlah eksemplar.
- Status ketersediaan.

### Fitur tambahan
- Search autocomplete.
- Filter kategori.
- Filter program studi.
- Filter tahun terbit.
- Sorting judul terbaru dan terlama.
- Pagination.
- Halaman detail buku.
- Rekomendasi koleksi terkait berdasarkan kategori.

### Business Rules
- Pencarian harus tetap dapat dilakukan ketika sebagian metadata tidak tersedia.
- Buku yang tidak tersedia tetap ditampilkan.
- Status ketersediaan harus diperbarui berdasarkan jumlah eksemplar yang dapat dipinjam.
- Buku dengan jumlah stok tersedia nol ditampilkan sebagai tidak tersedia.

Kriteria penerimaan:
- Mahasiswa dapat mencari buku menggunakan judul atau penulis.
- Hasil pencarian dapat difilter.
- Detail koleksi menampilkan lokasi dan ketersediaan buku.

## FR-03 — KOLEKSI DIGITAL

**Prioritas: P0**

**Deskripsi:** Modul untuk menyediakan akses terhadap dokumen elektronik yang dimiliki atau memiliki izin akses oleh perpustakaan.

### Jenis koleksi
- E-book.
- E-journal.
- Artikel ilmiah.
- Prosiding seminar.
- Modul pembelajaran.
- Dokumen akademik.
- Referensi penelitian.

### Fitur
- Menampilkan daftar koleksi digital.
- Pencarian koleksi digital.
- Filter berdasarkan program studi.
- Filter berdasarkan jenis dokumen.
- Detail dokumen.
- Preview dokumen.
- Baca dokumen secara daring.
- Download dokumen sesuai hak akses.
- Tautan ke sumber eksternal.

### Metadata dokumen
- Judul dokumen.
- Penulis.
- Tahun publikasi.
- Jenis dokumen.
- Abstrak atau deskripsi.
- Program studi.
- Kata kunci.
- File dokumen.
- Status akses.

### Business Rules
Setiap koleksi digital memiliki jenis akses:

1. Public: dapat dibaca dan diunduh.
2. Restricted: hanya dapat diakses oleh pengguna tertentu.
3. External: mengarahkan pengguna ke sumber eksternal.
4. Metadata Only: hanya informasi bibliografi yang dapat dilihat.

Sistem harus memeriksa hak akses sebelum memberikan file.

## FR-04 — REPOSITORI KARYA ILMIAH

**Prioritas: P0**

**Deskripsi:** Menyediakan repositori digital untuk menyimpan dan menelusuri karya ilmiah mahasiswa maupun dosen.

### Jenis koleksi
- Skripsi.
- Tugas akhir.
- Laporan penelitian.
- Publikasi dosen.
- Prosiding.
- Karya ilmiah mahasiswa.

### Fitur pencarian
- Judul penelitian.
- Nama penulis.
- Dosen pembimbing.
- Program studi.
- Tahun publikasi.
- Kata kunci.

### Informasi detail
- Judul penelitian.
- Nama penulis.
- NIM atau identitas akademik sesuai kebijakan.
- Dosen pembimbing.
- Program studi.
- Tahun publikasi.
- Abstrak.
- Kata kunci.
- File dokumen.
- Status akses.

### Pengaturan akses
- Full Access: dokumen dapat dibaca dan diunduh.
- Abstract Only: hanya abstrak yang dapat dilihat.
- Metadata Only: hanya informasi bibliografi yang dapat dilihat.
- Restricted: akses terbatas berdasarkan kewenangan.

### Hak pengelolaan
Pustakawan dapat:
- Menambahkan karya ilmiah.
- Mengubah metadata.
- Mengunggah dokumen.
- Mengatur hak akses.
- Menghapus atau mengarsipkan koleksi sesuai kebijakan.

## FR-05 — PEMINJAMAN BUKU

**Prioritas: P0**

**Deskripsi:** Memfasilitasi mahasiswa mengajukan peminjaman buku melalui sistem.

### Alur peminjaman

1. Mahasiswa mencari buku.
2. Mahasiswa membuka detail koleksi.
3. Mahasiswa memilih buku yang tersedia.
4. Mahasiswa mengajukan peminjaman.
5. Sistem mencatat permohonan.
6. Petugas melakukan verifikasi.
7. Petugas memberikan konfirmasi.
8. Mahasiswa mengambil buku di perpustakaan.
9. Petugas mengonfirmasi penyerahan buku.
10. Sistem mencatat transaksi peminjaman dan tanggal pengembalian.

### Informasi peminjaman
- Nomor transaksi.
- Identitas mahasiswa.
- Buku yang dipinjam.
- Tanggal pengajuan.
- Tanggal peminjaman aktual.
- Batas pengembalian.
- Status permohonan.

### Status peminjaman
- Pending.
- Approved.
- Rejected.
- Ready for Pickup.
- Borrowed.
- Returned.
- Overdue.
- Cancelled.

### Business Rules
- Permohonan hanya dapat dilakukan apabila buku tersedia.
- Persetujuan petugas diperlukan sebelum transaksi peminjaman aktif.
- Stok harus diperbarui ketika buku benar-benar diserahkan.
- Tanggal pengembalian dihitung berdasarkan tanggal peminjaman aktual.
- Durasi peminjaman dan batas maksimal buku mengikuti kebijakan perpustakaan.
- Sistem harus mencegah dua transaksi aktif menggunakan eksemplar fisik yang sama.

## FR-06 — PENGEMBALIAN DAN RIWAYAT PEMINJAMAN

**Prioritas: P0**

**Deskripsi:** Modul untuk mencatat pengembalian buku dan menyimpan riwayat transaksi mahasiswa.

### Fitur mahasiswa
- Melihat buku yang sedang dipinjam.
- Melihat tanggal peminjaman.
- Melihat batas pengembalian.
- Melihat status pengembalian.
- Melihat riwayat peminjaman.
- Melihat informasi keterlambatan.

### Fitur petugas
- Melihat daftar peminjaman aktif.
- Memproses pengembalian buku.
- Memeriksa tanggal pengembalian.
- Mencatat kondisi buku.
- Memperbarui status transaksi.
- Mengelola catatan keterlambatan.

### Business Rules
- Pengembalian hanya dapat diproses untuk transaksi berstatus Borrowed atau Overdue.
- Setelah pengembalian dikonfirmasi, stok buku diperbarui.
- Jika terlambat, sistem menghitung selisih hari berdasarkan tanggal jatuh tempo.
- Ketentuan denda atau sanksi mengikuti kebijakan perpustakaan, bukan ditetapkan otomatis tanpa konfigurasi.

## FR-07 — BEBAS PUSTAKA DIGITAL

**Prioritas: P0 — Priority Administrative Service**

**Deskripsi:** Menyediakan layanan pengajuan dan penerbitan surat keterangan bebas pustaka secara digital.

### Alur layanan

**Tahap 1 — Pengajuan**
- Mahasiswa membuka menu bebas pustaka.
- Mengisi formulir pengajuan.
- Mengunggah dokumen persyaratan.
- Mengirim pengajuan.

**Tahap 2 — Verifikasi koleksi**
- Petugas memeriksa riwayat peminjaman.
- Memeriksa kewajiban pengembalian buku.
- Memeriksa transaksi yang masih aktif.

**Tahap 3 — Pemeriksaan administrasi**
- Petugas memeriksa kelengkapan persyaratan.
- Petugas mencatat kekurangan jika ada.
- Mahasiswa dapat memperbaiki persyaratan.

**Tahap 4 — Persetujuan**
- Petugas menyetujui pengajuan apabila seluruh kewajiban telah dipenuhi.

**Tahap 5 — Penerbitan surat**
- Sistem menghasilkan surat elektronik.
- Surat memiliki nomor surat.
- Surat memiliki kode verifikasi.
- Mahasiswa dapat mengunduh surat.

### Status pengajuan
- Draft.
- Submitted.
- Under Verification.
- Revision Required.
- Approved.
- Rejected.
- Issued.

### Informasi surat
- Nomor surat.
- Nama mahasiswa.
- NIM.
- Program studi.
- Tanggal penerbitan.
- Nama pejabat atau petugas berwenang.
- Tanda tangan sesuai prosedur resmi.
- QR Code atau kode verifikasi.
- Status keaslian surat.

### Business Rules
- Mahasiswa tidak dapat memperoleh surat sebelum seluruh kewajiban perpustakaan terpenuhi.
- Surat hanya diterbitkan oleh petugas yang memiliki kewenangan.
- Nomor surat harus unik.
- Dokumen yang telah diterbitkan harus tersimpan sebagai arsip.
- QR Code harus mengarah ke halaman verifikasi surat.
- Sistem harus menyediakan halaman verifikasi publik yang hanya menampilkan informasi minimum untuk memeriksa keaslian surat.

## FR-08 — KONSULTASI PUSTAKAWAN

**Prioritas: P1**

**Deskripsi:** Menyediakan sarana komunikasi antara mahasiswa dan pustakawan.

### Kebutuhan layanan
- Bantuan pencarian referensi.
- Rekomendasi literatur.
- Informasi akses jurnal.
- Panduan penggunaan database.
- Informasi layanan perpustakaan.

### Fitur
- Formulir konsultasi.
- Kategori konsultasi.
- Judul atau topik pertanyaan.
- Deskripsi pertanyaan.
- Lampiran opsional.
- Riwayat konsultasi.
- Balasan pustakawan.
- Status konsultasi.

### Status
- Open.
- Assigned.
- In Progress.
- Answered.
- Closed.

Rekomendasi tambahan: gunakan sistem percakapan berbasis thread agar mahasiswa dapat melihat riwayat komunikasi dalam satu tiket konsultasi.

## FR-09 — NOTIFIKASI

**Prioritas: P1**

**Deskripsi:** Memberikan pemberitahuan otomatis kepada pengguna terkait aktivitas perpustakaan.

### Jenis notifikasi
- Permohonan peminjaman diterima.
- Permohonan peminjaman disetujui atau ditolak.
- Pengembalian buku mendekati jatuh tempo.
- Buku tersedia kembali.
- Pengajuan bebas pustaka sedang diproses.
- Pengajuan memerlukan revisi.
- Surat bebas pustaka telah diterbitkan.
- Balasan konsultasi tersedia.

### Fitur
- Notification Center.
- Penanda notifikasi belum dibaca.
- Riwayat notifikasi.
- Notifikasi berdasarkan akun.
- Pengaturan preferensi notifikasi.

Rekomendasi implementasi awal:
- In-app notification.
- Email notification sebagai pengembangan lanjutan.

## FR-10 — DASHBOARD MONITORING PERPUSTAKAAN

**Prioritas: P1**

**Deskripsi:** Menyediakan informasi statistik dan evaluasi operasional perpustakaan untuk pengelola dan pimpinan fakultas.

### Indikator utama

| Indikator | Informasi |
|---|---|
| Pengunjung perpustakaan | Total pengunjung |
| Pengguna layanan digital | Total pengguna aktif layanan |
| Peminjaman buku | Total transaksi peminjaman |
| Koleksi tersedia | Total koleksi dan eksemplar tersedia |
| Akses koleksi digital | Jumlah akses dokumen |
| Pengajuan bebas pustaka | Total pengajuan |
| Waktu penerbitan | Rata-rata waktu proses surat |
| Kepuasan pengguna | Hasil penilaian layanan |
| Koleksi populer | Koleksi paling sering dicari |

### Komponen visualisasi
- Summary cards.
- Grafik peminjaman bulanan.
- Grafik akses koleksi digital.
- Distribusi koleksi berdasarkan program studi.
- Statistik pengajuan bebas pustaka.
- Grafik tren penggunaan layanan.
- Tabel aktivitas terbaru.
- Daftar koleksi paling banyak dicari.

### Filter monitoring
- Rentang tanggal.
- Bulan.
- Tahun.
- Program studi.
- Jenis layanan.

---

# 5. USER FLOW / BUSINESS PROCESS

## 5.1 Alur pencarian referensi

Mahasiswa → Dashboard → Cari Referensi → Hasil Pencarian → Detail Buku → Informasi Ketersediaan → Peminjaman atau Referensi Terkait.

## 5.2 Alur koleksi digital

Mahasiswa → Koleksi Digital → Cari Dokumen → Detail Dokumen → Pemeriksaan Hak Akses → Baca Online / Download / Akses Eksternal.

## 5.3 Alur peminjaman buku

Mahasiswa → Pilih Buku → Ajukan Peminjaman → Verifikasi Petugas → Persetujuan → Pengambilan Buku → Konfirmasi Penyerahan → Transaksi Aktif.

## 5.4 Alur pengembalian buku

Transaksi Aktif → Pemeriksaan Jatuh Tempo → Mahasiswa Mengembalikan Buku → Petugas Memeriksa Buku → Konfirmasi Pengembalian → Stok Diperbarui → Riwayat Tersimpan.

## 5.5 Alur bebas pustaka

Mahasiswa → Formulir Pengajuan → Unggah Persyaratan → Verifikasi Koleksi → Pemeriksaan Administrasi → Persetujuan → Penerbitan Surat → QR Verification → Selesai.

## 5.6 Alur konsultasi

Mahasiswa → Formulir Konsultasi → Tiket Dibuat → Petugas Ditugaskan → Petugas Membalas → Mahasiswa Menerima Jawaban → Tiket Ditutup.

---

# 6. SYSTEM ARCHITECTURE

## 6.1 Arsitektur Teknologi

Sistem menggunakan pendekatan frontend-backend separation dengan REST API.

**Frontend**
- React.js.
- Tailwind CSS.
- React Router.
- Axios atau Fetch API.
- TanStack Query untuk pengelolaan server state.
- Recharts untuk visualisasi dashboard.

**Backend**
- Python.
- FastAPI.
- SQLAlchemy ORM.
- Pydantic untuk validasi data.
- Alembic untuk database migration.
- JWT untuk autentikasi.
- Background task / scheduler untuk notifikasi terjadwal.

**Database**
- MySQL 8.x.
- Relational database.
- Foreign key.
- Indexing.
- Transaction management.

**File Storage**
- Penyimpanan PDF.
- Penyimpanan sampul buku.
- Penyimpanan dokumen persyaratan.
- Penyimpanan karya ilmiah.
- Penyimpanan surat bebas pustaka.

Rekomendasi: pisahkan file storage dari database. MySQL menyimpan metadata dan lokasi file, sedangkan file disimpan pada media penyimpanan yang dikonfigurasi.

## 6.2 Diagram Arsitektur

```text
                 USER
                   |
                   v
          REACT + TAILWIND CSS
                   |
                   v
              REST API
                   |
                   v
             FASTAPI SERVER
                   |
       +-----------+-----------+
       |           |           |
       v           v           v
   AUTHENTIC.   SERVICES    VALIDATION
       |           |           |
       +-----------+-----------+
                   |
                   v
             SQLALCHEMY ORM
                   |
                   v
               MYSQL DB
                   |
       +-----------+-----------+
       |           |           |
       v           v           v
    STORAGE    NOTIFICATION  REPORTING
       |
       v
  PDF / IMAGE / DOC
```

## 6.3 Struktur Backend

Rekomendasi struktur proyek:

```text
backend/
│
├── app/
│   ├── main.py
│   ├── core/
│   │   ├── config.py
│   │   ├── security.py
│   │   ├── database.py
│   │   └── permissions.py
│   │
│   ├── models/
│   │   ├── user.py
│   │   ├── book.py
│   │   ├── category.py
│   │   ├── digital_collection.py
│   │   ├── repository.py
│   │   ├── loan.py
│   │   ├── return_record.py
│   │   ├── clearance.py
│   │   ├── consultation.py
│   │   └── notification.py
│   │
│   ├── schemas/
│   ├── routers/
│   │   ├── auth.py
│   │   ├── users.py
│   │   ├── books.py
│   │   ├── collections.py
│   │   ├── repository.py
│   │   ├── loans.py
│   │   ├── returns.py
│   │   ├── clearances.py
│   │   ├── consultations.py
│   │   ├── notifications.py
│   │   └── dashboard.py
│   │
│   ├── services/
│   ├── repositories/
│   ├── dependencies/
│   └── utils/
│
├── uploads/
├── migrations/
├── tests/
├── requirements.txt
└── .env
```

## 6.4 Struktur Frontend

```text
frontend/
│
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── forms/
│   │   └── tables/
│   │
│   ├── layouts/
│   │   ├── PublicLayout.jsx
│   │   ├── StudentLayout.jsx
│   │   └── AdminLayout.jsx
│   │
│   ├── pages/
│   │   ├── public/
│   │   ├── auth/
│   │   ├── student/
│   │   ├── librarian/
│   │   └── admin/
│   │
│   ├── features/
│   │   ├── catalog/
│   │   ├── digital-library/
│   │   ├── repository/
│   │   ├── borrowing/
│   │   ├── returns/
│   │   ├── clearance/
│   │   ├── consultation/
│   │   ├── notifications/
│   │   └── dashboard/
│   │
│   ├── services/
│   │   ├── api.js
│   │   ├── auth.service.js
│   │   └── ...
│   │
│   ├── hooks/
│   ├── contexts/
│   ├── routes/
│   ├── utils/
│   ├── App.jsx
│   └── main.jsx
│
└── package.json
```

---

# 7. DATABASE DESIGN

Database menggunakan MySQL dengan relasi antarentitas untuk menjaga konsistensi data dan transaksi perpustakaan.

## 7.1 Rancangan Tabel Utama

| Tabel | Fungsi |
|---|---|
| users | Menyimpan data akun |
| roles | Menyimpan jenis role |
| permissions | Menyimpan daftar izin |
| role_permissions | Relasi role dan permission |
| study_programs | Data program studi |
| categories | Kategori koleksi |
| authors | Data penulis |
| books | Metadata buku |
| book_copies | Data setiap eksemplar buku |
| digital_collections | Koleksi digital |
| repositories | Repositori karya ilmiah |
| loans | Transaksi peminjaman |
| loan_items | Detail buku dalam transaksi |
| returns | Data pengembalian |
| clearances | Pengajuan bebas pustaka |
| clearance_documents | Dokumen persyaratan |
| clearance_letters | Surat bebas pustaka |
| consultations | Tiket konsultasi |
| consultation_messages | Pesan konsultasi |
| notifications | Data notifikasi |
| search_logs | Riwayat pencarian |
| access_logs | Catatan aktivitas pengguna |
| audit_logs | Riwayat perubahan data |

## 7.2 Relasi Database

```text
ROLES
  |
  +---- USERS
           |
           +---- LOANS
           |       |
           |       +---- LOAN_ITEMS
           |                 |
           |                 +---- BOOK_COPIES
           |                            |
           |                            +---- BOOKS
           |
           +---- CLEARANCES
           |       |
           |       +---- CLEARANCE_DOCUMENTS
           |       |
           |       +---- CLEARANCE_LETTERS
           |
           +---- CONSULTATIONS
           |       |
           |       +---- CONSULTATION_MESSAGES
           |
           +---- NOTIFICATIONS

BOOKS
  |
  +---- CATEGORIES
  |
  +---- AUTHORS

DIGITAL_COLLECTIONS
  |
  +---- STUDY_PROGRAMS

REPOSITORIES
  |
  +---- STUDY_PROGRAMS
```

Catatan: diagram tersebut merupakan gambaran hubungan konseptual. Implementasi final perlu menetapkan foreign key dan tabel penghubung untuk relasi many-to-many, khususnya buku dengan penulis dan peminjaman dengan eksemplar.

## 7.3 Field Penting Setiap Tabel

**users**
- id (PK)
- name
- email
- password_hash
- student_number
- study_program_id (FK)
- role_id (FK)
- is_active
- created_at
- updated_at

**books**
- id (PK)
- title
- isbn
- publisher
- publication_year
- category_id (FK)
- shelf_location
- description
- cover_image
- created_at
- updated_at

**book_copies**
- id (PK)
- book_id (FK)
- accession_number
- condition
- availability_status

**digital_collections**
- id (PK)
- title
- author
- document_type
- publication_year
- study_program_id (FK)
- abstract
- file_path
- access_level
- external_url
- created_at

**repositories**
- id (PK)
- title
- author_id / author_name
- student_number
- supervisor
- study_program_id (FK)
- publication_year
- abstract
- keywords
- file_path
- access_level
- created_at

**loans**
- id (PK)
- transaction_code
- user_id (FK)
- requested_at
- approved_at
- borrowed_at
- due_date
- status
- processed_by (FK)

**loan_items**
- id (PK)
- loan_id (FK)
- book_copy_id (FK)
- returned_at
- condition_on_return

**clearances**
- id (PK)
- application_number
- user_id (FK)
- submitted_at
- verification_status
- administrative_status
- revision_note
- approved_by (FK)
- issued_at

**clearance_letters**
- id (PK)
- clearance_id (FK)
- letter_number
- file_path
- verification_code
- issued_at
- issued_by (FK)

**consultations**
- id (PK)
- ticket_number
- user_id (FK)
- subject
- category
- status
- assigned_to (FK)
- created_at
- closed_at

**notifications**
- id (PK)
- user_id (FK)
- title
- message
- notification_type
- is_read
- created_at

Catatan implementasi:
- Semua tabel transaksi sebaiknya menggunakan primary key numerik.
- Gunakan foreign key dan indexing pada kolom pencarian.
- Nomor transaksi, nomor pengajuan, dan kode verifikasi harus memiliki unique constraint.
- Gunakan soft delete untuk data yang perlu dipertahankan sebagai arsip.
- Gunakan transaksi MySQL untuk perubahan stok dan status peminjaman agar tidak terjadi inkonsistensi.

---

# 8. API SPECIFICATION

Backend FastAPI menggunakan REST API dengan prefix `/api/v1`.

## 8.1 Authentication

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | /auth/login | Login |
| POST | /auth/refresh | Refresh token |
| POST | /auth/logout | Logout |
| GET | /auth/me | Informasi pengguna aktif |
| PUT | /auth/profile | Update profil |
| PUT | /auth/password | Ubah password |

## 8.2 Book Catalog

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /books | Daftar buku dan pencarian |
| GET | /books/{id} | Detail buku |
| POST | /books | Tambah buku |
| PUT | /books/{id} | Update buku |
| DELETE | /books/{id} | Arsipkan buku |
| GET | /categories | Daftar kategori |
| GET | /books/{id}/copies | Daftar eksemplar |

Contoh query:

`GET /api/v1/books?q=algoritma&category_id=7&page=1&limit=12`

## 8.3 Digital Collections

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /digital-collections | Daftar koleksi |
| GET | /digital-collections/{id} | Detail koleksi |
| POST | /digital-collections | Tambah koleksi |
| PUT | /digital-collections/{id} | Update koleksi |
| GET | /digital-collections/{id}/access | Validasi hak akses |

## 8.4 Repository

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /repositories | Pencarian karya ilmiah |
| GET | /repositories/{id} | Detail karya ilmiah |
| POST | /repositories | Tambah karya ilmiah |
| PUT | /repositories/{id} | Update metadata |
| PATCH | /repositories/{id}/access | Ubah hak akses |

## 8.5 Borrowing & Returns

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | /loans | Ajukan peminjaman |
| GET | /loans/my | Peminjaman mahasiswa |
| GET | /loans | Daftar seluruh transaksi |
| GET | /loans/{id} | Detail transaksi |
| PATCH | /loans/{id}/approve | Setujui peminjaman |
| PATCH | /loans/{id}/reject | Tolak peminjaman |
| PATCH | /loans/{id}/pickup | Konfirmasi penyerahan |
| POST | /returns | Proses pengembalian |
| GET | /returns/history | Riwayat pengembalian |

## 8.6 Clearance

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | /clearances | Pengajuan bebas pustaka |
| GET | /clearances/my | Pengajuan mahasiswa |
| GET | /clearances | Daftar pengajuan |
| GET | /clearances/{id} | Detail pengajuan |
| POST | /clearances/{id}/documents | Upload persyaratan |
| PATCH | /clearances/{id}/verify | Verifikasi |
| PATCH | /clearances/{id}/approve | Persetujuan |
| POST | /clearances/{id}/issue | Penerbitan surat |
| GET | /clearances/verify/{code} | Verifikasi keaslian surat |

## 8.7 Consultation & Notifications

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | /consultations | Buat konsultasi |
| GET | /consultations/my | Riwayat konsultasi |
| GET | /consultations | Daftar konsultasi petugas |
| POST | /consultations/{id}/messages | Kirim pesan |
| PATCH | /consultations/{id}/status | Update status |
| GET | /notifications | Daftar notifikasi |
| PATCH | /notifications/{id}/read | Tandai dibaca |
| PATCH | /notifications/read-all | Tandai semua dibaca |

## 8.8 Dashboard

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /dashboard/summary | Statistik utama |
| GET | /dashboard/loans | Statistik peminjaman |
| GET | /dashboard/collections | Statistik koleksi |
| GET | /dashboard/digital | Statistik akses digital |
| GET | /dashboard/clearances | Statistik bebas pustaka |
| GET | /dashboard/popular-searches | Pencarian terpopuler |

---

# 9. USER INTERFACE & PAGE REQUIREMENTS

Antarmuka harus memiliki desain modern, profesional, responsif, dan konsisten. Pengalaman pengguna dibedakan antara portal mahasiswa dan dashboard administrasi.

## 9.1 Public Landing Page

Halaman yang dapat diakses sebelum login.

Komponen:
- Navbar.
- Hero section KALIBRASI FT.
- Search bar pencarian referensi.
- Kategori program studi.
- Koleksi terbaru.
- Karya ilmiah terbaru.
- Informasi layanan perpustakaan.
- Panduan penggunaan.
- Footer.

## 9.2 Authentication Pages

- Login.
- Lupa password.
- Reset password.

## 9.3 Student Dashboard

Sidebar:
- Dashboard.
- Cari Referensi.
- Koleksi Digital.
- Repositori.
- Peminjaman.
- Riwayat Peminjaman.
- Bebas Pustaka.
- Konsultasi Pustakawan.
- Notifikasi.
- Profil.

Konten dashboard:
- Sapaan mahasiswa.
- Statistik peminjaman aktif.
- Informasi jatuh tempo.
- Status bebas pustaka.
- Koleksi terbaru.
- Rekomendasi referensi.
- Aktivitas terakhir.

## 9.4 Librarian Dashboard

Sidebar:
- Dashboard.
- Manajemen Buku.
- Kategori Koleksi.
- Koleksi Digital.
- Repositori.
- Permohonan Peminjaman.
- Pengembalian.
- Pengajuan Bebas Pustaka.
- Konsultasi.
- Notifikasi.
- Laporan.

Konten dashboard:
- Total koleksi.
- Buku tersedia.
- Buku sedang dipinjam.
- Permohonan menunggu verifikasi.
- Pengembalian terlambat.
- Pengajuan bebas pustaka.
- Aktivitas terbaru.

## 9.5 Admin Dashboard

Sidebar:
- Dashboard.
- Pengguna.
- Role & Permission.
- Program Studi.
- Master Data.
- Audit Log.
- Pengaturan Sistem.

## 9.6 Management Dashboard

Konten:
- Statistik pengunjung.
- Total pengguna.
- Statistik peminjaman.
- Statistik koleksi.
- Akses koleksi digital.
- Tren layanan.
- Statistik bebas pustaka.
- Kepuasan pengguna.

---

# 10. NON-FUNCTIONAL REQUIREMENTS

## 10.1 Performance
- Halaman utama harus dimuat secara efisien.
- Pencarian menggunakan pagination.
- Database menggunakan indexing pada kolom pencarian.
- File besar tidak disimpan langsung sebagai BLOB di MySQL.
- Endpoint statistik menggunakan query agregasi yang efisien.

Target performa yang direkomendasikan:
- Respons API normal: P95 maksimal 1 detik pada beban normal.
- Pencarian katalog: P95 maksimal 1,5 detik pada beban normal.
- Halaman utama: Largest Contentful Paint maksimal 2,5 detik pada kondisi pengujian yang ditentukan.

## 10.2 Security
- Password tidak boleh disimpan dalam bentuk plaintext.
- Menggunakan HTTPS.
- Validasi seluruh input backend.
- Pembatasan file upload berdasarkan MIME type dan ukuran.
- Proteksi terhadap SQL Injection.
- Proteksi terhadap XSS dan CSRF sesuai mekanisme autentikasi.
- Pembatasan percobaan login.
- Validasi hak akses pada setiap endpoint.
- Audit log untuk aktivitas administratif.
- Dokumen terbatas tidak boleh diakses hanya dengan menebak URL file.

## 10.3 Reliability
- Backup database secara berkala.
- Penanganan error terstruktur.
- Logging aktivitas server.
- Database transaction untuk operasi peminjaman dan pengembalian.
- Validasi konsistensi stok buku.

## 10.4 Usability
- Responsive untuk desktop, tablet, dan smartphone.
- Navigasi konsisten.
- Formulir mudah dipahami.
- Informasi status ditampilkan dengan jelas.
- Pesan kesalahan menggunakan Bahasa Indonesia.
- Tampilan aksesibel dan memiliki kontras yang memadai.

## 10.5 Maintainability
- Backend menggunakan modular architecture.
- Frontend menggunakan reusable components.
- Pemisahan business logic dan database access.
- Database menggunakan migration.
- Dokumentasi API melalui Swagger/OpenAPI FastAPI.
- Unit test dan integration test.

---

# 11. PRIORITY & DEVELOPMENT ROADMAP

Pengembangan dilakukan bertahap agar fitur inti dapat digunakan sebelum seluruh modul pendukung diselesaikan.

## Phase 1 — Foundation & Core Library

Prioritas utama:
- Autentikasi.
- Role-based access.
- Dashboard dasar.
- Manajemen kategori.
- Manajemen buku.
- Pencarian referensi.
- Detail koleksi.
- Manajemen eksemplar.

Output: mahasiswa dapat mencari koleksi dan petugas dapat mengelola katalog perpustakaan.

## Phase 2 — Digital Academic Resources

Fitur:
- Koleksi digital.
- Repositori karya ilmiah.
- Manajemen metadata.
- Pengaturan hak akses.
- Preview dan download dokumen.

Output: platform memiliki pusat referensi akademik digital.

## Phase 3 — Library Administration

Fitur:
- Pengajuan peminjaman.
- Verifikasi petugas.
- Konfirmasi pengambilan.
- Pengembalian buku.
- Riwayat peminjaman.
- Informasi keterlambatan.

Output: transaksi peminjaman dan pengembalian berjalan secara digital.

## Phase 4 — Digital Clearance

Fitur:
- Pengajuan bebas pustaka.
- Upload persyaratan.
- Verifikasi koleksi.
- Pemeriksaan administrasi.
- Persetujuan.
- Generate surat PDF.
- QR Code verification.

Output: layanan bebas pustaka dapat dilakukan melalui sistem.

## Phase 5 — Supporting Services & Analytics

Fitur:
- Konsultasi pustakawan.
- Notifikasi otomatis.
- Dashboard monitoring.
- Statistik penggunaan.
- Laporan operasional.
- Evaluasi kepuasan pengguna.

Output: sistem terintegrasi dengan monitoring dan evaluasi layanan perpustakaan.

---

# 12. ACCEPTANCE CRITERIA

Sistem dinyatakan memenuhi kebutuhan awal apabila:

1. Pengguna dapat login dan memperoleh akses sesuai role.
2. Mahasiswa dapat melakukan pencarian referensi.
3. Sistem dapat menampilkan metadata dan ketersediaan buku.
4. Pustakawan dapat menambah, mengubah, dan mengarsipkan koleksi.
5. Mahasiswa dapat mengakses koleksi digital sesuai hak akses.
6. Repositori dapat dicari berdasarkan metadata akademik.
7. Mahasiswa dapat mengajukan peminjaman buku.
8. Petugas dapat memverifikasi peminjaman.
9. Pengembalian dapat dicatat dan memperbarui stok.
10. Riwayat transaksi dapat dilihat oleh mahasiswa.
11. Mahasiswa dapat mengajukan bebas pustaka.
12. Petugas dapat memverifikasi dan menerbitkan surat.
13. Surat memiliki kode verifikasi yang dapat diperiksa.
14. Mahasiswa dapat melakukan konsultasi pustakawan.
15. Sistem dapat mengirimkan notifikasi layanan.
16. Pimpinan dapat melihat statistik perpustakaan.
17. Sistem memiliki pembatasan hak akses dan pencatatan aktivitas administratif.

---

# 13. RISKS & DEPENDENCIES

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Data koleksi belum tersedia secara digital | Katalog tidak lengkap | Migrasi data koleksi secara bertahap |
| Metadata buku tidak konsisten | Pencarian kurang akurat | Standarisasi metadata |
| Dokumen digital memiliki hak akses berbeda | Potensi pelanggaran hak cipta | Access control |
| Data peminjaman tidak sinkron | Stok tidak akurat | Database transaction |
| Persyaratan bebas pustaka belum terstandar | Proses verifikasi terhambat | Konfigurasi persyaratan |
| Koneksi internet tidak stabil | Layanan terganggu | Optimasi dan monitoring server |
| Pengguna tidak terbiasa dengan sistem | Adopsi rendah | Panduan dan sosialisasi |

## 13.1 Dependencies

Pengembangan membutuhkan:
- Data inventaris buku perpustakaan.
- Data program studi Fakultas Teknik.
- Data mahasiswa yang dapat digunakan untuk autentikasi.
- Kebijakan peminjaman dan pengembalian.
- Ketentuan bebas pustaka.
- Format resmi surat bebas pustaka.
- Data karya ilmiah.
- Dokumen digital yang memiliki izin akses.
- Penanggung jawab pengelolaan sistem.

---

# 14. RECOMMENDED DEVELOPMENT PRINCIPLES

Prinsip yang harus diterapkan selama pengembangan:

**1. Modular Architecture**

Setiap fitur memiliki modul terpisah agar pengembangan dan pemeliharaan lebih mudah.

**2. API-First Development**

Backend menyediakan API yang terdokumentasi dan dapat diuji secara independen sebelum diintegrasikan dengan React.

**3. Role-Based Access Control**

Seluruh fitur memiliki pengaturan izin berdasarkan peran pengguna.

**4. Data Integrity**

Data peminjaman, pengembalian, stok, dan bebas pustaka harus saling terhubung dan konsisten.

**5. Digital Document Management**

Pengelolaan dokumen harus memiliki metadata, hak akses, dan mekanisme penyimpanan yang aman.

**6. Responsive Interface**

Seluruh halaman harus dapat digunakan dengan baik melalui desktop maupun perangkat mobile.

**7. Auditability**

Aktivitas penting seperti persetujuan peminjaman, pengubahan hak akses, verifikasi bebas pustaka, dan penerbitan surat harus dapat ditelusuri.

---

# 15. PRODUCT SUCCESS METRICS

Keberhasilan sistem dapat dievaluasi menggunakan indikator berikut:

| Indikator | Ukuran keberhasilan |
|---|---|
| Pencarian referensi | Pengguna berhasil menemukan koleksi |
| Koleksi digital | Jumlah akses dokumen |
| Repositori | Jumlah karya ilmiah terindeks |
| Peminjaman | Jumlah transaksi digital |
| Pengembalian | Persentase transaksi tercatat |
| Bebas pustaka | Rata-rata waktu penerbitan |
| Konsultasi | Persentase konsultasi terselesaikan |
| Notifikasi | Persentase notifikasi terkirim |
| Kepuasan | Penilaian pengguna |
| Adopsi | Jumlah pengguna aktif |

Target numerik ditetapkan setelah tersedia baseline penggunaan dan kebijakan operasional perpustakaan.

---

# 16. FINAL PRODUCT DEFINITION

KALIBRASI FT dikembangkan sebagai platform layanan perpustakaan digital yang menggabungkan tiga kebutuhan utama:

1. **Academic Reference Center** — pusat pencarian buku, koleksi digital, dan karya ilmiah.
2. **Library Administration System** — sistem administrasi peminjaman, pengembalian, dan bebas pustaka.
3. **Library Management & Monitoring** — pusat pengelolaan koleksi, pelayanan pengguna, notifikasi, dan evaluasi kinerja perpustakaan.

Dengan arsitektur React + Tailwind CSS pada frontend, FastAPI pada backend, dan MySQL sebagai database, sistem dirancang agar modular, terintegrasi, aman, dan dapat dikembangkan secara bertahap.

**End of Product Requirements Document — KALIBRASI FT v1.0**