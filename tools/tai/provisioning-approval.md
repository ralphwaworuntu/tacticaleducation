# Usulan persetujuan lokal · sesudah checkpoint 32

**Keputusan yang diminta.** Izinkan provisioning lokal secara bertahap pada instance rehearsal UUID `6e8efdbd-ea7a-11f1-80d4-00155de70785`. Paket ini masih usulan. Catat keputusan per tahap sebelum eksekusi. Operator wajib memastikan namespace, UUID, port, datadir, identitas efektif dan isolasi jaringan masih sesuai. Konfirmasi perimeter jika jaringan, relay atau aturan inbound berubah.

## Tiga schema, tujuh identitas

Gunakan utf8mb4 dan utf8mb4_unicode_ci pada ketiga schema. Collation server tetap utf8mb4_0900_ai_ci. Batasi host akun ke jalur loopback yang dibuktikan melalui CURRENT_USER(); periksa hasil pencocokan host. Tanpa wildcard host, GRANT OPTION atau hak global.

| Schema | Akun lokal | Hak yang diusulkan |
|---|---|---|
| tactical_education_dev | tai_dev_app | SELECT, INSERT, UPDATE, DELETE pada schema dev |
| tactical_education_dev | tai_dev_seed | SELECT, INSERT pada target seed yang direview; UPDATE sementara hanya jika batch membutuhkannya |
| tactical_education_dev | tai_dev_mig | Hak DDL/DML minimum sesuai daftar objek dan operasi batch yang disetujui, lalu cabut |
| tactical_education_stg | tai_stg_app | SELECT, INSERT, UPDATE, DELETE pada schema stg |
| tactical_education_stg | tai_stg_seed | SELECT, INSERT pada target seed yang direview; perubahan hak memerlukan catatan batch |
| tactical_education_stg | tai_stg_mig | Hak minimum per batch pada schema stg, lalu cabut |
| tactical_education_test | tai_test | DML saat integration test; transisi ke peran migrasi memerlukan runner berhenti, pemutusan sesi, rotasi operator dan pencabutan sebelum kembali ke test |

## Urutan dan bukti penerimaan

1. **Provisioning dan D.3B.** Buat schema dan akun dengan kredensial unik. Pisahkan material bootstrap, operator migrasi, seed, runtime dan test. Simpan rahasia operator pada vault privat ext4. Jangan gunakan fallback DATABASE_URL untuk test. Konfirmasi grants positif/negatif dengan fixture, termasuk penolakan lintas schema, DDL oleh runtime, DELETE oleh seed dan penggunaan credential migration oleh proses umum. Periksa privilege efektif serta akses VHD, vault dan broker dari login aktual sebelum menutup NS-48.
2. **Backup dan restore.** Ajukan target restore sementara yang berbeda dan terisolasi beserta batas penyimpanan. Backup privat, verifikasi checksum dan waktu pemulihan, bandingkan metadata, jumlah baris sintetis dan relasi. Hentikan bila target restore berisi objek tak terduga. Persetujuan tiga schema di atas tidak memberikan izin menimpa salah satunya.
3. **D.7A dan rehearsal migrasi.** Pertahankan byte 29 migration.sql. Tunggu metadata schema tersanitasi dan rekonsiliasi enam checksum ledger. Ajukan metode rehearsal dan daftar grants per batch setelah bukti restore tersedia. Jangan menulis ulang ledger historis. Rekam hasil replay, casing, constraint, default, collation dan diff metadata.
4. **Seed-lite.** Ajukan versi fixture fiktif, tabel, batas perubahan dan cara pemulihan sesudah rehearsal diterima. Uji dampak pengulangan, cabut hak sementara dan verifikasi jumlah baris. Pertahankan HOLD jika bukti prasyarat belum lengkap.

Jika validasi identitas, grants atau jaringan gagal, hentikan langkah berjalan dan unit khusus bila perlu. Pertahankan datadir, backup dan log privat untuk inspeksi. Penghapusan schema atau data memerlukan keputusan tersendiri.
