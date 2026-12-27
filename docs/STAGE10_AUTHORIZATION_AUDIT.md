# Audit Otorisasi Endpoint - Tahap 10

Inventaris OpenAPI berisi 83 endpoint aplikasi. Pengujian otorisasi difokuskan pada endpoint privat dan peran sensitif:

| Area | Perlindungan |
|---|---|
| Auth/profile/logout | `current_user` |
| Buku/eksemplar/kategori penulisan | `require_role` pustakawan/admin |
| Peminjaman/pengembalian | role mahasiswa/pustakawan/admin dan kepemilikan mahasiswa |
| Bebas pustaka | role; kepemilikan mahasiswa; verifikasi publik hanya minimum |
| Konsultasi | owner atau pustakawan/admin; mahasiswa lain ditolak |
| Notifikasi | `current_user` dan filter `user_id` |
| Admin | `require_permission` berbasis role_permissions |
| Dashboard/pimpinan | role admin/pustakawan/pimpinan; pimpinan menerima agregat |

Temuan kritis:
- Permission role telah ditegakkan pada API Tahap 8 dan pencabutan langsung menghasilkan 403.
- Admin terakhir dilindungi dari nonaktif.
- Tiket konsultasi dilindungi kepemilikan.
- Endpoint publik verifikasi hanya mengembalikan data minimum dan kode palsu ditolak.
- Rate limit login telah dipindahkan ke tabel database agar bertahan restart.
