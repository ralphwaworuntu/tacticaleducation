# Migration Reconciliation Register

Ruang lingkup TAI-04.03B. Target MySQL 8.0.46 pada ext4 dan lower_case_table_names=0. Source produksi f4f5649, baseline lokal df7ef88. Audit sebelumnya menemukan satu versi blob per path pada riwayat lokal terjangkau. Tidak ada dari enam hash ledger yang berhasil direkonstruksi. Kesetaraan file produksi saat ini dengan lokal 29/29; ledger cocok 23/29. Seluruh dampak di bawah merupakan analisis statis. Fresh rehearsal dan drift schema aktual berstatus NOT TESTED.

## 20251224131349_

| Pemeriksaan | Bukti / evaluasi |
|---|---|
| SHA-256 ledger | e89a52291f6c5841bcf45b3901973364b4f49db667b5a51ffe0182c6eb0f942a |
| SHA-256 source produksi | 28303506b9b717871659b7154177fec06bf6962711db9751adb301bb62f918af |
| SHA-256 lokal | 28303506b9b717871659b7154177fec06bf6962711db9751adb301bb62f918af |
| Masalah SQL | `ALTER TABLE newsarticle`, `transaction`, dan `user` berbeda huruf dari `NewsArticle`, `Transaction`, dan `User` pada migrasi pertama. `MemberArea` menambahkan FK ke `User`, sementara token verifikasi mendapat indeks unik. |
| Dampak instalasi baru | Pada schema kosong dengan casing 0, referensi pertama `newsarticle` diperkirakan gagal. Migrasi korektif di akhir rantai tidak akan tercapai. |
| Dampak database existing | Login/verifikasi email, aktivasi transaksi dan relasi MemberArea dapat bergantung pada kolom atau indeks yang sudah ada. Kegagalan fresh belum membuktikan kerusakan produksi. |
| Rekomendasi dan bukti wajib | Bandingkan nama persis empat tabel, definisi kolom, nullability, keunikan token dan aksi FK. Uji pada schema kosong serta salinan schema-only. |

## 20251225030841_update_system_v1_0_1

| Pemeriksaan | Bukti / evaluasi |
|---|---|
| SHA-256 ledger | 121905cfadae303d16ce5c28aff48beb5f91bceac6a49270e67f78ed704ca304 |
| SHA-256 source produksi | be934709ff9727674690a5a7587853ec5ffedc67f7e2493fcd6d2de313094f28 |
| SHA-256 lokal | be934709ff9727674690a5a7587853ec5ffedc67f7e2493fcd6d2de313094f28 |
| Masalah SQL | `membershippackage` dan `transaction` dirujuk lowercase. Terdapat FK mandiri Transaction dan relasi addon/paket-materi serta unique index komposit. |
| Dampak instalasi baru | ALTER awal dapat gagal; kegagalan di tengah dapat meninggalkan sebagian DDL terpasang. |
| Dampak database existing | Kuota, kaitan transaksi dan akses materi dapat memiliki perilaku berbeda jika unique/FK atau aksi SET NULL/CASCADE tidak setara. |
| Rekomendasi dan bukti wajib | Cocokkan kolom kuota, index unik dan urutan kolom, FK dan aksi penghapusan. Uji duplikasi serta referensi fiktif dengan target terisolasi setelah izin. |

## 20251228103000_update_cermat_base_digits

| Pemeriksaan | Bukti / evaluasi |
|---|---|
| SHA-256 ledger | 0090018360402eb9b7e16f771fccc5cbcd588b5627654dae0c5c2f5236a65895 |
| SHA-256 source produksi | b1f5fd053f72b8aedc2012d582b5029b5725e6656500169a711628ab20c5c5f8 |
| SHA-256 lokal | b1f5fd053f72b8aedc2012d582b5029b5725e6656500169a711628ab20c5c5f8 |
| Masalah SQL | `CermatSession.baseDigits` ditambahkan sebagai TEXT NOT NULL dengan DEFAULT literal tanpa tanda kurung. |
| Dampak instalasi baru | Pada MySQL 8 default non-NULL untuk TEXT memerlukan bentuk ekspresi. Verifikasi kegagalan atau penerimaan pada build dan SQL mode yang ditetapkan. |
| Dampak database existing | Kolom perantara kemudian diganti nama. Ketiadaan `baseDigits` pada schema akhir belum membuktikan migrasi lama gagal. |
| Rekomendasi dan bukti wajib | Bandingkan bentuk final `baseSet`, default terkanonisasi, dan naskah historis bila tersedia. Uji langkah ini terpisah dengan kolom sebelumnya sesuai prasyarat. |

## 20251228121500_add_cermat_letter_mode

| Pemeriksaan | Bukti / evaluasi |
|---|---|
| SHA-256 ledger | 55ef6cc3d4e5189d99bd3cadfa0e1b42805d74b013d67d6b5b3dcde0818a43fe |
| SHA-256 source produksi | f67daa833b01037f415b6a3131952b145766e5deabf45b4e495b1122cb656792 |
| SHA-256 lokal | f67daa833b01037f415b6a3131952b145766e5deabf45b4e495b1122cb656792 |
| Masalah SQL | `CermatSession.mode` bertipe enum; `CHANGE baseDigits baseSet TEXT ... DEFAULT` mengulang risiko default; `CermatAnswer.userAnswer` dan `correctAnswer` berubah tipe/nullability. |
| Dampak instalasi baru | Memerlukan keberadaan `baseDigits`. ALTER pertama dapat menggagalkan urutan sebelum perubahan jawaban diterapkan. |
| Dampak database existing | Ketidaksamaan enum, ukuran string, atau nullability berpengaruh pada penyimpanan jawaban dan pembacaan sesi lama. |
| Rekomendasi dan bukti wajib | Bandingkan enum, urutan nilai, tipe, ukuran, default dan nullability kedua tabel. Uji data fiktif NULL/teks serta pembacaan sesi setelah kedua langkah. |

## 20251230073731_update_system_v2_5

| Pemeriksaan | Bukti / evaluasi |
|---|---|
| SHA-256 ledger | e9a8e66e06be2d0f4807f8561a1e70f8b77f2088a1079587debb807395214124 |
| SHA-256 source produksi | 6b0ccb886c0837b63c4ad5600eceda8824b847481cd4a2b28b8387351bab01e4 |
| SHA-256 lokal | 6b0ccb886c0837b63c4ad5600eceda8824b847481cd4a2b28b8387351bab01e4 |
| Masalah SQL | CREATE/DROP INDEX pada `examblock`, lalu banyak ALTER lowercase. `CermatAttempt` serta dua FK mengacu ke nama mixed-case. |
| Dampak instalasi baru | Indeks bisa gagal sejak pernyataan pertama; urutan pembuatan dan penghapusan indeks menentukan dukungan FK. Banyak DDL memperbesar risiko keadaan parsial. |
| Dampak database existing | Indeks, hubungan attempt, dokumentasi gambar dan sessionVersion mungkin telah valid di produksi; perubahan ulang dapat menabrak objek atau data valid. |
| Rekomendasi dan bukti wajib | Bandingkan indeks pengganti dan lama beserta urutan kolom, PK, kedua FK, target tabel dan referential actions. Uji setiap checkpoint DDL dan integritas relasi sintetis. |

## 20260111052617_logika_waktu_ujian

| Pemeriksaan | Bukti / evaluasi |
|---|---|
| SHA-256 ledger | e2d9f31f195e7f54eae025c789b946c436ba4819a0a450060b8d08407bd28590 |
| SHA-256 source produksi | 385e2e3ff651b71833aae23bbdc652e3c32a3ab8b4b58debfa37ff2322286fa4 |
| SHA-256 lokal | 385e2e3ff651b71833aae23bbdc652e3c32a3ab8b4b58debfa37ff2322286fa4 |
| Masalah SQL | ALTER pada `examcontrolconfig` berbeda dari `ExamControlConfig`. `startAt` dan `endAt` menjadi DATETIME(3) NULL. |
| Dampak instalasi baru | DDL diperkirakan gagal pada nama tabel persis yang dibuat rantai sebelumnya dengan casing 0. |
| Dampak database existing | Perbedaan presisi, nullability atau default dapat mengubah perilaku jadwal tanpa menghasilkan selisih checksum baru. |
| Rekomendasi dan bukti wajib | Bandingkan nama, precision, nullability dan default kedua kolom. Uji jadwal fiktif dengan NULL dan milidetik pada target rehearsal. |

## Keputusan setelah perbandingan schema dan rehearsal

Checkpoint 35 menguji mekanisme pada tabel TEMPORARY sintetis, hanya dalam instance restore. Dengan lower_case_table_names=0, pembacaan tabel menggunakan variasi huruf menghasilkan ERROR 1146. TEXT NOT NULL DEFAULT dengan literal string ditolak ERROR 1101, sedangkan default string berbentuk ekspresi dalam tanda kurung diterima dan menghasilkan nilai fixture yang diharapkan. Ini menguji perilaku engine, tanpa menjalankan enam migration historis.

Saat metadata schema-only tersedia, prioritaskan pemetaan nama fisik per objek: periksa model NewsArticle, Transaction dan ExamControlConfig beserta atribut @map/@@map pada schema Prisma dari commit yang akan direhearsal. Cocokkan casing persis, tipe/default, ordinal indeks, endpoint FK dan aksi referensial dengan metadata. Untuk dua perubahan CermatSession, bedakan default literal, ekspresi, nullability dan nilai existing pada fixture. Ajukan pilihan replay/baseline dan manifest sebelum eksekusi; sesudah rehearsal yang disetujui, bandingkan metadata dan integritas relasi. Enam selisih ledger belum terselesaikan.

1. Migrasi tambahan bersifat forward-only untuk objek existing yang perbedaannya terbukti. Jalur ini tidak dapat memperbaiki replay yang sudah gagal pada migrasi nomor dua. Bandingkan metadata sebelum/sesudah dan uji integritas fixture.
2. Baseline schema baru untuk instalasi kosong dapat dipertimbangkan bila struktur kanonis tervalidasi. Verifikasi seluruh indeks, constraint, default, charset, collation, serta cara melanjutkan perubahan berikut tanpa memalsukan ledger.
3. Bootstrap khusus target kosong dapat mengonstruksi schema kanonis secara terpisah dan kemudian diuji konvergensinya dengan metadata. Wajib menolak target berisi objek dan mendokumentasikan bagaimana deploy berikutnya mengenali baseline.

Belum ada opsi terpilih. Bukti kelulusan mencakup diff metadata per objek, tes nilai/relasi fiktif, kemajuan migration berikutnya, dan restore terisolasi dengan hasil terukur. Pertahankan byte 29 migration.sql serta ledger existing. Referensi [aturan default tipe MySQL](https://dev.mysql.com/doc/refman/8.0/en/data-type-defaults.html).
