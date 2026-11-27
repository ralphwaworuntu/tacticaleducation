Halo Tim Developer,

Untuk membandingkan struktur MySQL produksi TACTICAL EDUKASI dengan 29 migrasi di development, mohon kirim satu ekspor metadata schema-only yang telah disanitasi. Kami perlu memeriksa enam checksum historis dan kompatibilitas kapitalisasi pada Linux.

Mohon sertakan nama semua tabel dengan kapitalisasi persis, character set dan collation schema/tabel/kolom, serta definisi kolom (urutan, tipe lengkap termasuk enum dan presisi, nullable, default literal atau ekspresi, generated/extra). Sertakan primary key, semua unique index dan indeks lainnya beserta nama, urutan kolom, prefix dan jenisnya. Untuk foreign key dan constraint, sertakan nama, kolom dan tabel rujukan dengan kapitalisasi persis, aksi ON UPDATE/DELETE, serta definisi CHECK bila ada.

Format yang sesuai ialah metadata information_schema atau SHOW CREATE TABLE yang telah disanitasi. Prioritas pertama ialah NewsArticle, Transaction, User, MemberArea, MembershipPackage, tabel penghubung paket/materi, ExamBlock, CermatSession, CermatAnswer, CermatAttempt, ExamControlConfig, dan tabel Practice/Tryout yang disentuh migrasi. Jika suatu objek tidak ditemukan, mohon tandai demikian. Mohon catat waktu pengambilan dan versi MySQL.

Cukup kirim definisi struktur. Mohon keluarkan seluruh isi baris, INSERT, identitas siswa, akun/grants, host, password, token, DEFINER dan komentar atau default yang memuat informasi privat. Jika sebuah nilai disunting, tandai lokasi suntingannya agar kami dapat membedakan redaksi dari perbedaan schema. Terima kasih.
