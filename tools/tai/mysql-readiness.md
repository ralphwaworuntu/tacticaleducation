# TAI-04.03B/C/D.3B · Paket keputusan instalasi lokal

Target kompatibilitas MySQL Community Server 8.0.46, Windows x64. Paket ZIP Oracle berukuran 248009349 byte telah diverifikasi dengan GnuPG terhadap fingerprint BCA43417C3B485DD128EC6D4B7B3B788A8D3785C. SHA-256 arsip adalah 28e9eda019d88eff4478d811ea2110b83f02a3966be157fe91cc55def3ab0d4d. Sumber [ZIP resmi](https://cdn.mysql.com/Downloads/MySQL-8.0/mysql-8.0.46-winx64.zip), [signature](https://cdn.mysql.com/Downloads/MySQL-8.0/mysql-8.0.46-winx64.zip.asc) dan [kunci Oracle](https://dev.mysql.com/doc/refman/8.0/en/checking-gpg-signature.html).

## Pilihan dan prasyarat

Native Windows menghindari perubahan XAMPP serta instalasi platform virtual. Gunakan hanya nama service dan direktori khusus di bawah. Windows x64, runtime VC++ x64 tersedia. Periksa ulang kapasitas untuk datadir, dump, restore terpisah dan margin, port 3316, portproxy, service, direktori kosong serta ACL. Bandingkan SHA-256 dan signature lagi bila memakai salinan lain. Simpan program read-only untuk service dan pengguna aplikasi. Batasi datadir, konfigurasi dan event log privat ke administrator serta identitas service yang ditunjuk.

Windows biasanya menginisialisasi lower_case_table_names=1. Jika produksi memakai 0, gunakan MySQL terisolasi pada volume Linux case-sensitive untuk rehearsal paritas. WSL2/Docker memerlukan izin terpisah, ruang disk, dan desain listener berbeda. Guard Windows sekarang mensyaratkan mysqld.exe lokal. Gunakan Linux hanya setelah penyesuaian guard distro, proses dan network namespace ditinjau. Pilihan casing harus ditetapkan sebelum inisialisasi datadir. Hasil inspeksi per file tersedia melalui `node tools/tai/mysql-compatibility.cjs`. Migrasi lama memakai User/user antara lain. Verifikasi ledger dan 29 checksum produksi, sql_mode, character set dan collation sebelum rehearsal.

## Tindakan setelah izin instalasi

Perintah berikut adalah rancangan operator. Persetujuan instalasi mencakup ekstraksi, inisialisasi datadir baru, serta satu service manual. Pembentukan schema/akun, migrasi, seed dan restore memerlukan keputusan tersendiri. Jalankan dari PowerShell dengan direktori tujuan baru dan izin minimum.

```powershell
$root = 'C:\TacticalAI\MySQL8046'
$zip = '<salinan ZIP yang sudah diverifikasi>'
if (Test-Path -LiteralPath $root) { throw 'Tinjau direktori tujuan yang sudah ada' }
if (Get-Service -Name 'TacticalAI-MySQL8046' -ErrorAction SilentlyContinue) { throw 'Nama service sudah digunakan' }
Expand-Archive -LiteralPath $zip -DestinationPath $root
$server = Join-Path $root 'mysql-8.0.46-winx64\bin\mysqld.exe'
$ini = Join-Path $root 'my.ini'
```

Buat ACL dan simpan konfigurasi berikut di my.ini. Untuk jalur native, contoh ini berlaku setelah nilai casing 1 dikonfirmasi atau Direktur menerima batas paritas untuk rehearsal lokal. Lengkapi sql_mode, character set dan collation sesuai informasi developer. Disable MySQL X agar service hanya membuka port yang disetujui.

```ini
[mysqld]
basedir=C:/TacticalAI/MySQL8046/mysql-8.0.46-winx64
datadir=C:/TacticalAI/MySQL8046/data
bind-address=127.0.0.1
port=3316
mysqlx=OFF
local_infile=OFF
lower_case_table_names=1
log-error=C:/TacticalAI/MySQL8046/mysql-private.err
```

```powershell
& $server "--defaults-file=$ini" --validate-config
if ($LASTEXITCODE) { throw 'Konfigurasi gagal' }
& $server "--defaults-file=$ini" --initialize
if ($LASTEXITCODE) { throw 'Inisialisasi gagal' }
& $server --install-manual TacticalAI-MySQL8046 "--defaults-file=$ini"
if ($LASTEXITCODE) { throw 'Registrasi service gagal' }
```

Operator membatasi service ke identitas Windows khusus dengan akses baca program dan tulis data/log sebelum start. Password bootstrap sementara di log privat ditangani oleh operator. Pemeriksaan setelah start meliputi PID/path, loopback, UUID baru, versi, datadir dan port. Rekam pin dari konfigurasi operator independen. Untuk rollback hentikan hanya service TacticalAI-MySQL8046, cocokkan ImagePath, lalu gunakan `& $server --remove TacticalAI-MySQL8046`. Arsipkan data/config dan log privat untuk investigasi. Penghapusan datadir memerlukan keputusan terpisah.

## Profil, grants dan batas Prisma

Template dapat ditampilkan melalui `node -e "console.log(require('./backend/safety/operator-profile.cjs').template('local-dev','seed'))"`. Gunakan local-dev, local-stg, local-test atau local-unit. Tujuh identitas DB memakai password acak independen milik operator. local-test hanya memakai TEST_DATABASE_URL, local-unit bebas DB. Simpan berkas di direktori profil privat ber-ACL user. Untuk aplikasi gunakan nama local-dev.env dan seterusnya, untuk peran terpisah gunakan local-dev.migration.env, local-dev.seed.env dan pasangan staging. Test menggunakan satu akun untuk role yang diizinkan. Jalankan verifyCredentialSeparation pada tujuh profil sebelum pelepasan. Pin UUID, lokasi binary/datadir, host akun dan kunci kepemilikan seed acak 32 byte disimpan terpisah dari repo, ACL user/admin. Semua placeholder harus diganti sebelum provisioning selesai.

D.3B memerlukan transport yang dapat mengikat pemeriksaan identitas dan pekerjaan ke sesi fisik yang sama. Gunakan adapter transaksi interaktif Serializable, validasi listener sebelum koneksi, dan periksa ulang setelah SHOW GRANTS. Pertahankan penolakan PrismaClient aplikasi sampai adapter dan koneksi aktual terbukti. Client hasil generate engine=none memerlukan jalur runtime lokal yang disetujui terpisah. Jangan menggunakan layanan proxy eksternal. Akun app hanya DML scoped, seed minimum SELECT/INSERT (UPDATE bila disahkan), migration mendapat hak DDL minimum sementara sesuai SQL. Batasi grant per DB dan escape underscore pada pola scope saat partial_revokes=OFF. Jangan memberikan hak global operasional, role warisan, atau GRANT OPTION. Uji akun negatif satu per satu.

## Seed-lite dan sembilan skenario penerimaan aktual

Seed memakai satu transaksi serializable, ID berbasis HMAC per fixture, pemeriksaan seluruh konflik sebelum penulisan, serta constraint DB untuk balapan. Terapkan dry-run kemudian apply terpisah setelah approval, ulangi dan harapkan created=0. Simulasi dua tutor menggunakan ADMIN existing dengan akun nonaktif. Kunci kepemilikan harus bertahan antarrun. Uji persaingan dua transaksi dan rollback saat error. Jangan membuka akses login pada fixture.

Harness database-acceptance.cjs mengevaluasi NS-22–27, 45, 46 dan 58. Ikat query dev/test/seed ke sesi lokal terverifikasi, dan observer read-only pada data fiktif. Gunakan snapshot baris berurutan berdasarkan primary key dan struktur sebelum/sesudah. Siapkan akun berlebih khusus salinan disposable untuk NS-25, UUID keliru untuk NS-27, email fixture dengan ID non-seed untuk NS-46, dan kuis kontrol serta kuis milik pengujian untuk NS-58. Untuk NS-58 gunakan cleanupLiveData existing dan catat snapshot semua record di luar kepemilikan run. Jangan jalankan pada data produksi. NS-48 membutuhkan isolasi kredensial dari direct CLI atau kontrol eksekusi operator sebelum pemberian akses migration; launcher saja tidak mengendalikan binari vendor.

## Backup, restore dan pengukuran

Sebelum migrasi, hentikan penulis lokal, cocokkan identitas, grants dan ledger, pastikan semua tabel InnoDB, periksa tidak ada DDL aktif. Untuk masing-masing tiga DB jalankan mysqldump versi terverifikasi dari distribusi yang sama dengan opsi --defaults-file privat sebagai argumen pertama, --protocol=TCP --host=127.0.0.1 --port=3316 --single-transaction --quick --skip-lock-tables --no-tablespaces --set-gtid-purged=OFF --column-statistics=0 dan --result-file ke direktori sementara ber-ACL operator. Pilih persis satu nama DB dari daftar lokal. Periksa exit code, ukuran, tabel, ledger, trigger/routine/event bila digunakan dan hak baca yang diperlukan. Awasi kegagalan parsial sebelum promosi.

Pakai envelope(input,output,key) pada dump tertutup dengan kunci acak 32 byte yang disimpan terpisah. Catat SHA-256 ciphertext, versi server, UUID, waktu UTC, checksum ledger, jumlah dan digest baris per tabel serta commit. Replikasi salinan terenkripsi secara privat ke media terpisah yang disetujui. Retensi usulan 7 harian dan 4 mingguan, plus backup sebelum migrasi sampai restore dan gate disahkan. Pembersihan hanya dengan konfirmasi retensi dan keberadaan salinan yang lolos restore.

Restore ke instance rehearsal kosong dengan datadir, UUID dan port tersendiri. Cocokkan pin target dan pastikan operator memilih schema lokal yang tepat. Verifikasi checksum lalu envelope(input,output,key,true) ke direktori privat. Baru berikan plaintext terautentikasi ke mysql client pada target rehearsal dengan login file privat dan schema eksplisit. Jangan menyertakan --force. Catat waktu mulai hingga seluruh tabel, FK, jumlah/digest baris, ledger dan smoke read lulus. Catat RTO aktual dan jarak snapshot terhadap titik pemulihan untuk RPO. Pada kegagalan, isolasi target restore, tahan migrasi dan pertahankan backup lama. Bersihkan plaintext sementara sesuai kebijakan operator. Uji envelope sintetis hanya membuktikan enkripsi/dekripsi dan penolakan modifikasi.
