# Pemeriksaan kompatibilitas data existing · 28 November 2026

Baseline: commit `6b47928` (source website existing) dibandingkan dengan HEAD `feature/tai-safety-guard`. Hanya pemeriksaan source dan git lokal; tanpa akses produksi.

| # | Pertanyaan | Hasil | Bukti |
|---|---|---|---|
| 1 | Tabel/kolom existing dihapus atau diubah? | PASS (source) | `schema.prisma`: hanya penambahan. Enum `Role` +`DIRECTOR`,`TUTOR` di akhir daftar, 3 relasi balik pada `User` (tanpa kolom DB), dan tabel Live Quiz baru (`Quiz`, `QuizQuestion`, `QuizOption`, `LiveSession`, `LivePlayer`, `LiveAnswer`, `LiveQuestionState`, `LiveResult`). Tidak ada file source yang dihapus atau di-rename di `backend/src`, `backend/prisma`, `frontend/src`. |
| 2 | Perubahan struktur yang berpotensi menghilangkan data? | PASS (source) | Tiga migrasi tambahan, semuanya additive (`CREATE TABLE` Live Quiz; `ADD COLUMN ... NULL` untuk `avatarId` dan `avatarUrl`). Tidak ada `DROP`/`TRUNCATE`/`DELETE` pada migrasi atau SQL additive. SQL role (`backend/prisma/additive/20261128_*_role.sql`) hanya `MODIFY ENUM` superset dengan urutan lama dipertahankan; belum diterapkan di mana pun. |
| 3 | Role berubah sehingga akun lama tidak bisa login? | PASS (kode) | ADMIN/MEMBER tetap diarahkan ke `/admin` dan `/app`; `authorize` menerima daftar role yang sama. Peran kini dibaca dari DB, nilainya identik dengan klaim token lama sehingga token yang beredar tetap berlaku. Bukti dinamis dengan data nyata: NOT TESTED. |
| 4 | Riwayat lama menjadi tidak terbaca? | PASS (source) | Modul tryout, latihan, kecermatan, ranking, transaksi, referral dan materi tidak diubah. Perubahan backend hanya `access.policy`, `middlewares/auth`, `auth.service` (pengecualian `ensureMemberArea` hanya untuk DIRECTOR/TUTOR), `routes/index`, `liveGateway`, modul `tutor`. Bukti dengan data nyata: NOT TESTED. |
| 5 | Migration berpotensi merusak data? | PASS (source) | 26 migrasi baseline tidak berubah; 3 migrasi lanjutan hanya menambah. Total 29. |

## Persyaratan sebelum deployment produksi (belum terpenuhi)
1. **Enam selisih checksum historis** harus direkonsiliasi (lihat `migration-reconciliation.md`). Status: HOLD.
2. **Urutan penerapan**: kode baru aman dijalankan dengan enum lama karena baris ADMIN/MEMBER tetap valid; namun pembuatan akun TUTOR/DIRECTOR gagal di DB sampai `20261128_*_role.sql` diterapkan lewat prosedur migrasi yang disetujui, setelah backup dan uji di staging. Panel Manajemen User sudah menawarkan peran TUTOR, jadi terapkan SQL role sebelum fitur itu dibuka.
3. **File pengaman lokal tidak boleh ikut produksi** (lihat aturan `tai-data-preservation.mdc`). Perbedaan terhadap baseline: `backend/src/config/env.ts` (profil lokal berpath Windows), `backend/src/config/prisma.ts` (melempar `E_DB_PROVISIONING_PENDING`), skrip `backend/package.json` (`prisma:deploy`, `seed`, dan lainnya mengarah ke guard), `backend/prisma/seed.ts` (dinonaktifkan; versi produksi harus dipulihkan dari baseline dan tidak dijalankan di produksi), `frontend/vite.config.ts` dan `frontend/index.html`.
4. **Prisma client** harus digenerate dari schema final pada pipeline build produksi, bukan memakai hasil generate lokal (`--no-engine`).
5. **Data nyata**: bandingkan jumlah baris sebelum dan sesudah migration, uji login akun existing (hash password tidak boleh berubah) dan uji fungsi utama pada staging terisolasi dari salinan backup.
6. **Tutor Portal**: data jadwal, absensi, evaluasi, dokumentasi dan laporan masih SIMULASI dan belum punya tabel. Tabel baru nanti harus additive dan terpisah dari tabel existing.
7. Seluruh syarat backup, restore, staging, rollback dan persetujuan Direktur pada bagian E kebijakan tetap berlaku.
