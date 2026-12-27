# Laporan Audit Kelompok A

## Lingkup dan bukti lingkungan

Kelompok A dijalankan dari inventaris yang tersedia di root workspace `INVENTARIS_TOMBOL.md` (file yang disebut `audit/INVENTARIS_TOMBOL.md` tidak ada). Backend dijalankan pada database MySQL terpisah `kalibrasi_ft_audit`, frontend pada `127.0.0.1:5173`, dan Playwright Chromium dipakai untuk smoke browser. Database audit memerlukan workaround data-only saat persiapan migrasi/seed; kode aplikasi tidak diubah.

Skrip/bukti:
- `audit/audit_A_smoke.js`
- `audit/audit_A_authenticated.js`
- `audit/audit_A_api.py`
- `audit/audit_A_results.json`
- `audit/audit_A_authenticated.json`
- screenshot `audit/screens_A/*`

## Tabel status

Status di bawah dihitung per entri layar/kumpulan kontrol dari inventaris A, bukan klaim bahwa setiap kontrol individual telah diklik.

| ID | layar | kontrol | status | bukti (nama uji/screenshot) |
|---|---|---|---|---|
| A01 | bebas_pustaka_kalibrasi_ft | Portal Mahasiswa; RP Raka Pratama Wijaya; Ajukan Bebas Pustaka | TIDAK DIUJI | rute privat `/bebas-pustaka` dibuka sebagai mahasiswa; skrip tidak menguji aksi individual semua kontrol |
| A02 | detail_konsultasi_kalibrasi_ft | Portal Mahasiswa; Konsultasi Pustakawan; Notifikasi; RP Raka Pratama Wijaya; Kembali; Lihat Katalog; Kirim Pesan | TIDAK DIUJI | rute `/konsultasi-pustakawan/1` adalah layar terproteksi; tidak ada sesi pada smoke awal |
| A03 | detail_peminjaman_kalibrasi_ft | Peminjaman Saya; RP Raka Pratama Wijaya; ikon arrow-left; Ajukan Perpanjangan (+7 Hari) | TIDAK DIUJI | belum ada uji klik aksi/perpanjangan pada browser |
| A04 | detail_pengajuan_kalibrasi_ft | Bebas Pustaka; RP Raka Pratama Wijaya; ikon arrow-left; Lihat Pratinjau Surat | TIDAK DIUJI | aplikasi belum memiliki rute detail pengajuan yang terpetakan pada inventaris |
| A05 | kalibrasi_ft_dashboard_mahasiswa | Buka menu; Notifikasi; Tandai dibaca; Cari Referensi; Ajukan Bebas Pustaka; Lihat Semua; Mulai Konsultasi Baru | TIDAK DIUJI | `/dashboard` berhasil dibuka; aksi individual belum diklik |
| A06 | konsultasi_pustakawan_kalibrasi_ft | Konsultasi Baru; modal; kategori/pilihan; Kirim Konsultasi; filter; daftar tiket | TIDAK DIUJI | `/konsultasi-pustakawan` berhasil dibuka; belum ada uji semua kontrol |
| A07 | notifikasi_kalibrasi_ft | Tandai Semua Sudah Dibaca; filter; detail/tindakan notifikasi | TIDAK DIUJI | `/notifikasi` berhasil dibuka; aksi belum diklik |
| A08 | peminjaman_saya_kalibrasi_ft | Pinjam Buku Baru; filter; Detail | TIDAK DIUJI | `/peminjaman-saya` berhasil dibuka; aksi belum diklik |
| A09 | pencarian_referensi_kalibrasi_ft | pilihan sumber/prodi/sort; detail; pinjam; baca/unduh; antre | TIDAK DIUJI | `/cari-referensi` berhasil menampilkan 20 buku; kontrol individual belum diuji |
| A10 | pengajuan_bebas_pustaka_kalibrasi_ft | kembali; detail; file; checkbox; batal; kirim | TIDAK DIUJI | rute pengajuan ada; belum diuji semua kontrol |
| A11 | profil_mahasiswa_kalibrasi_ft | Simpan Perubahan; Perbarui Kata Sandi; kontrol keamanan | TIDAK DIUJI | `/profil` berhasil dibuka; aksi belum diklik |
| A12 | riwayat_peminjaman_kalibrasi_ft | pilihan semua status | TIDAK DIUJI | `/riwayat-peminjaman` berhasil dibuka; kontrol belum diuji |
| A13 | surat_bebas_pustaka_kalibrasi_ft | Cek Verifikasi; Salin Kode Verifikasi | TIDAK DIUJI | surat belum ada pada database seed uji; aksi tidak dapat dibuktikan |
| A14 | verifikasi_surat_kalibrasi_ft | Lihat Surat Saya; Verifikasi Sekarang; contoh QR; kode verifikasi | LULUS | `/verifikasi-surat/not-a-real-code` menolak dengan “Kode verifikasi tidak valid”; 404 API untuk kode palsu sesuai harapan |

## Jumlah per status

| Status | Jumlah |
|---|---:|
| LULUS | 1 |
| GAGAL | 0 |
| BELUM ADA | 0 |
| TIDAK DIUJI | 13 |
| **Total entri layar/kumpulan kontrol diperiksa** | **14** |

## Daftar masalah

| ID | tingkat | langkah ulang | diharapkan | terjadi | dugaan penyebab |
|---|---|---|---|---|---|
| A-K01 | Kritis | Buat database baru; jalankan `alembic upgrade head` | Migrasi fresh database selesai | h3 mencoba `DROP INDEX visit_date` dan gagal `Can't DROP 'visit_date'` | Migrasi asumsi indeks yang tidak ada pada DB fresh |
| A-K02 | Kritis | Jalankan migrasi head pada DB fresh lalu `seed.py` | Seed berhasil satu kali | `seed.py` gagal duplikat `loan_limit_days` / `users.manage` | Migrasi dan seed mengisi settings/permissions yang sama |
| A-H01 | Tinggi | Login mahasiswa lalu buka `/konsultasi-pustakawan/1` milik seed/tiket lain | Hanya pemilik/staf dapat membuka; nonpemilik ditolak | API langsung: tamu 401, mahasiswa lain 403, pustakawan 200 | Otorisasi kepemilikan tampaknya diterapkan pada API; kontrol browser belum dibuktikan |
| A-M01 | Sedang | Buka `/dashboard` mahasiswa | Tidak ada warning React console | Console memiliki warning `asChild/aschild` pada Dashboard | Prop `asChild` diteruskan ke DOM oleh komponen Button |
| A-M02 | Sedang | Jalankan smoke unauthenticated; lihat request jaringan | Tidak ada request 4xx/5xx tak terduga | `/verifikasi-surat/not-a-real-code` menghasilkan 404 API yang diharapkan untuk kode palsu; smoke mencatat 404 sebagai console/resource | Endpoint publik mengembalikan 404 untuk kode tidak valid |
| A-R01 | Rendah | Cek sumber data UI terhadap inventaris | Tidak ada angka/nama contoh tersisa di UI produksi | Tidak ditemukan string inventaris/data contoh pada source frontend; seed backend berisi nama contoh Raka dan akun | Nama contoh dari seed, bukan source UI |

## Temuan audit otorisasi langsung

- Login mahasiswa: 200.
- Login mahasiswa kedua: 200.
- Login pustakawan: 200.
- Membuat tiket sebagai mahasiswa: 200.
- Tiket mahasiswa oleh tamu: 401.
- Tiket mahasiswa oleh mahasiswa lain: 403.
- Tiket mahasiswa oleh pustakawan: 200.
- Hasil ini membuktikan pemisahan kepemilikan/staf untuk endpoint konsultasi yang diuji.
