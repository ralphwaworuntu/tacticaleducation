# Usulan persetujuan lokal · sesudah checkpoint 32

**Posisi terbaru, checkpoint 34.** Tahap A dan B disetujui serta terlaksana. Dev/test/stg kosong pada utf8mb4_unicode_ci. Kedua app dan tai_test menerima empat hak DML pada schema sendiri; kedua seed hanya USAGE sampai ada objek seed yang disetujui. Profil klien berada di direktori per peran pada ext4; pemetaan UID pengujian dan ACL ada pada register penerimaan. Belum ada serah terima kredensial ke aplikasi Windows. Tahap C menunggu isolasi operator. Pengecualian sementara LAN/WAN tercatat di risk-decision-register.md.

**Keputusan Direktur, checkpoint 33.** Tiga schema dan tujuh akun disetujui bersyarat pada instance rehearsal UUID `6e8efdbd-ea7a-11f1-80d4-00155de70785`. Matriks sesuai pemisahan environment, batas biaya lokal, kontrol perubahan serta restore terisolasi pada Master Plan dan Blueprint V1. Provisioning menunggu bukti perimeter dan isolasi penyimpanan kredensial operator. Persetujuan migration dan seed tetap terpisah.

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

## Paket keputusan lanjutan

- **Perimeter dan operator.** Saat tersedia, lakukan satu uji dari perangkat LAN independen ketika service aktif. Untuk perimeter publik, minta bukti konfigurasi inbound/NAT upstream dari pengelola jaringan. Hindari scan eksternal. Vault ext4 tersedia tetapi status kernel dan handler interop belum memenuhi guard. Pembuktian harus memakai proses operator sebenarnya. Pertahankan guard dan bukti kernel asli.
- **Grants.** Tinjau pencocokan host akun dan privilege efektif. Periksa bahwa underscore dalam nama schema tidak memperluas cakupan grant ke schema lain. Akun migrasi hanya menerima hak per batch yang direview. Grant seed pada objek yang belum ada tetap tertunda. Ajukan selisih matriks sebelum memberikan hak lebih luas.
- **D.7A sebelum migration.** Periksa identitas dan kekosongan target sesudah schema dibuat, grants aktual, 29 checksum, metadata schema tersanitasi, enam selisih historis, backup terenkripsi, bukti restore dan rollback. Bahas casing dan default literal TEXT dalam keputusan replay/baseline. D.7A tidak mensyaratkan keberhasilan migration yang belum disetujui.
- **Restore terisolasi.** Ajukan satu instance lokal sementara pada datadir ext4 baru dengan UUID berbeda dan socket privat, tanpa TCP. Tetapkan batas penyimpanan dan verifikasi target kosong sebelum restore. Catat hash dump, autentikasi enkripsi, perbandingan schema/relasi/fixture dan waktu pemulihan. Pembuatan atau penghapusan instance ini masih memerlukan persetujuan khusus.
- **Migration dan seed-lite.** Setelah D.7A, ajukan commit, batch terurut dan checksum, target, grants sementara, bukti backup/restore serta kondisi berhenti. Nilai replay, metadata dan ledger setelah eksekusi. Ajukan seed-lite secara terpisah dengan versi fixture, tabel, batas row, peran dan uji idempotensi. Keduanya masih belum diizinkan.

### Usulan uji restore aktual

**Status CP35:** otorisasi satu target lokal digunakan. Restore schema kosong dan fixture sintetis selesai. Bukti dan waktu aktual ada pada testing-acceptance-register.md; image dipertahankan offline. Tidak diperlukan instance restore kedua untuk menutup uji ini.

**Satu keputusan yang diajukan untuk operator.** Apakah Direktur menyetujui pengembangan dan validasi broker terisolasi sebagai *usulan perubahan* kriteria interop? Prototipe sementara menolak akses interpreter dan dua socket WSL; guard saat ini tetap mensyaratkan handler nonaktif. Jika disetujui, broker perlu unit/artefak milik operator tepercaya, allowlist operasi dan manifest batch yang ditandatangani atau dipin ke commit tepercaya, namespace privat, penolakan socket/drive Windows, FD allowlist, kanal DB lokal terbatas yang dibuktikan, kredensial per batch berumur pendek, audit tanpa rahasia, pencabutan grants dan penghentian sesi di akhir. Verifikasi negatif dari runtime biasa serta akses lintas schema sebelum mengusulkan penerimaan. Persetujuan desain tidak mengizinkan kredensial, migration atau seed. Jika kriteria lama dipertahankan, gunakan target operator alternatif dengan handler benar-benar nonaktif setelah persetujuan arsitektur.

Gunakan satu instance sementara di ext4, MySQL 8.0.46, UUID baru, socket privat dan TCP dinonaktifkan. Usulan batas datadir 2 GiB; konfirmasi ruang bebas sebelum mulai dan hentikan sebelum batas terlampaui. Verifikasi realpath datadir/socket, UID service, UUID serta nihil listener sebelum membuka dump. Tolak target yang identik dengan instance rehearsal, berisi schema aplikasi, atau dapat dijangkau jaringan. Simpan kunci terpisah, cocokkan hash envelope checkpoint 34, verifikasi tag AES-GCM dan hash plaintext sebelum menyerahkan SQL ke client socket di target. Restore dump kosong dahulu dan bandingkan tiga schema, charset, collation dan jumlah objek. Untuk uji data, buat fixture hanya di instance disposable, uji salinan/pemulihan terpisah di sana, bandingkan jumlah, nilai dan relasi. Ukur waktu restore dari penyerahan dump sampai validasi selesai. Cadangan saat ini hanya struktur schema kosong, tanpa akun atau grants. Pemulihan identitas operasional memakai prosedur provisioning dan rotasi yang ditinjau. Belum ada restore atau persetujuan target baru.
