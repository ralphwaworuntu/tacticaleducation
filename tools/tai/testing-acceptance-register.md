# TAI-TAR-V1 · Addendum operasional Tahap 04

Checkpoint 26, 27 November 2026. Eksekutor Codex, target lokal TacticalAI-Ubuntu-24.04. Persetujuan dan risiko tercatat di risk-decision-register.md.

| Kasus | Bukti dan syarat penerimaan | Status |
|---|---|---|
| TAI-04.03B binary offline | Tujuh hash cocok; APT --no-download memasang dua core tepat versi dan lima library; nol upgrade/penghapusan. Trigger man-db dan libc-bin selesai, entri ldconfig tersedia. Client dan server 8.0.46-0ubuntu0.24.04.5. | PASS |
| Konfigurasi sebelum bootstrap | systemd-analyze verify dan mysqld --validate-config sebagai mysql lulus. secure_file_priv=NULL memblokir operasi file server; local_infile=OFF. Unit static/inactive, PID 0, datadir kosong mysql:mysql 0700 di ext4, TCP 3316 bebas saat diperiksa. | PASS |
| Hardening service aktual | Setelah startup verifikasi UID/PID, capabilities, NoNewPrivileges, direktori writable dan privat, umask, akses kredensial, listener tunggal loopback, akses Windows/LAN dan identitas SQL. Hentikan unit jika salah satu syarat gagal. Probe sintetis checkpoint 25 lulus. | NOT TESTED |
| NS-48 identitas | Gunakan login TacticalAI-Dev, konfirmasi SID dan grup, bukti negatif VHD, UNC/UID 0, vault/fixture dan profil operator, environment dan operasi admin. Penolakan harus dapat dibedakan dari target yang hilang atau VHD terkunci. | HOLD |
| NS-48 grants | Verifikasi identitas sesi SQL, grants minimum dan penolakan lintas peran sesudah provisioning diizinkan. | NOT TESTED |
| Rekonsiliasi | 29 berkas migrasi dilindungi manifest; enam selisih ledger historis menunggu metadata schema tersanitasi. | HOLD |

### Checkpoint 27 · akun dan persiapan pengujian

TacticalAI-Dev aktif dan PasswordLastSet tercatat. Satu-satunya membership grup lokal langsung ialah Users. Keanggotaan Administrators tidak ditemukan. Flag PasswordRequired saat pemeriksaan bernilai False. Atribut ini berbeda dari bukti password sudah ditetapkan.

ACL pada ProgramData/TacticalAI-Development memberi runtime ReadAndExecute di root serta control, dan Modify di workspace. Tiga file awal backend/safety (command, environment, database) disalin dan hash sumber/tujuan dicocokkan. Workspace ini baru mencakup source untuk uji akses. Tidak ada perubahan ACL pada profil ataupun worktree administrator.

Pemeriksaan token sebenarnya membutuhkan autentikasi Windows TacticalAI-Dev. Jalankan control/verify-runtime.ps1 pada identitas tersebut; ia memanggil probe terproteksi dan memeriksa akses baca/tulis workspace, VHD, dua direktori privat, fixture operator, hak administratif, nama variabel migrasi serta pemilihan UID 0. Catat keluaran dan exit code per sesi. Status autentikasi dan pengujian perilaku belum terverifikasi pada saat entri ini dibuat. Bootstrap dan startup menunggu bukti pemisahan; grants aktual tetap gate terpisah.

### Checkpoint 28 · password wajib dan uji login Windows

27 November 2026, host DESKTOP-ITLCLGS. PASS untuk persyaratan password. Perubahan administratif terbatas pada TacticalAI-Dev selesai dengan exit 0. PasswordRequired=True, PasswordLastSet tetap 22.29.08 WIB. Satu LogonUser interaktif lokal dengan string kosong ditolak dengan Win32 1326. Akun tetap aktif, membership lokal langsung hanya Users.

Dialog checkpoint 27 belum menghasilkan result.txt maupun out.txt. LastLogon kosong dan sesi konsol saat verifikasi milik operator. NOT TESTED untuk uji token runtime, walaupun ACL control dan workspace sudah diperiksa. Salinan probe control/windows-runtime-check.ps1 cocok dengan source checkpoint 27 (SHA-256 3D7DC0BC394E3897C23BC87B2371D60B4F4754B90CD625BDD1C32FCD3369FD7F). Administrator hanya memeriksa metadata atau berkas tepercaya. Hak Modify runtime terbatas pada workspace terpisah.

Resume melalui Switch user dan login TacticalAI-Dev. Task sementara TacticalAI-NS48-Interactive-CP28 terdaftar dengan pemicu logon khusus akun, Interactive dan Limited; registrasi exit 0. Tindakan memakai Windows PowerShell sistem dengan -NoProfile dan launcher dalam control baca-saja. Pemicu berlaku dua hari. Setelah login, periksa LastRunTime dan LastTaskResult melalui Task Scheduler dengan hak observasi yang sesuai, SID/principal dan action tepercaya, serta hasil per pemeriksaan pada workspace/ns48-runtime-cp28.txt. File di workspace dapat ditulis runtime dan hanya menjadi bukti pendamping. Bila pemicu kedaluwarsa atau exit nonzero, identifikasi hasil yang belum meyakinkan sebelum inisialisasi. NS-48, bootstrap, dan Quality Gate 04 HOLD.

### Checkpoint 29 · hasil login dan kegagalan peluncuran probe

27 November 2026 WIB. PASS untuk login TacticalAI-Dev pukul 22.40.55. Scheduler menjalankan task pada 22.40.56 dengan principal TacticalAI-Dev, logon Interactive dan run level Limited. LastTaskResult=1; NumberOfMissedRuns=0. Log Microsoft-Windows-PowerShell/Operational, event 4100 record 11475 pada SID runtime, menyebut verify-logon-cp28.ps1 diblokir karena eksekusi skrip dinonaktifkan. Tidak ada file hasil.

FAIL pada peluncuran probe; NOT TESTED untuk baca/tulis workspace, akses VHD, direktori privat, fixture operator, environment, operasi administratif dan pemilihan UID 0. Login ulang saja tidak mengatasi kebijakan ini. Sebelum mengulang, tetapkan jalur uji yang diizinkan. Apabila Direktur menyetujui perubahan kebijakan terbatas pada proses pengujian lokal, validasi hash kedua skrip dan ACL direktori control dari sisi operator, hormati kebijakan organisasi dan jalankan dengan token standard user.

Verifikasi read-only MySQL: unit inactive, MainPID=0, datadir kosong milik mysql:mysql dengan mode 0700. Bootstrap dan startup HOLD. Identitas SQL, hardening aktual, isolasi jaringan dan grants belum diuji. NS-48 dan Tahap 04 HOLD.

### Checkpoint 30 · hasil parsial uji principal Windows

27 November 2026 pukul 22.47.15 WIB, sesi TacticalAI-Dev yang sudah login. Task satu kali tanpa trigger, Interactive/Limited, memanggil satu proses Windows PowerShell -NoProfile -NonInteractive -ExecutionPolicy RemoteSigned. Kode akhir Scheduler 1. Task sementara dibersihkan setelah proses selesai. Persetujuan satu proses telah digunakan.

SHA-256 launcher verify-logon-cp28.ps1 adalah 23654B1E42B2DAFA12BAAE87E407BF891F25245DDC2C9E4CEE08BBD0124B3A56, probe windows-runtime-check.ps1 adalah 3D7DC0BC394E3897C23BC87B2371D60B4F4754B90CD625BDD1C32FCD3369FD7F. Isi launcher diperiksa, blob probe cocok dengan checkpoint 29, ACL root/control dan dua file hanya memberi runtime ReadAndExecute, tanpa reparse point. Ketiga target fixture serta VHD dipersiapkan operator sebagaimana dicatat pada checkpoint sebelumnya.

- PASS untuk token runtime, pembacaan source serta pembuatan, pembacaan dan penghapusan file kerja sintetis. PASS untuk penolakan membuka VHD dan fixture operator, serta enumerasi direktori privat dan direktori operator sintetis. Bukti berasal dari urutan probe yang berhenti pada kesalahan pertama: event PowerShell pada langkah registry membuktikan proses melewati seluruh langkah itu. Launcher hanya menulis pesan terakhir apabila gagal.
- FAIL pada klasifikasi hasil registry. Permintaan writable OpenSubKey gagal dengan HRESULT 0x8013150A. Ini konsisten dengan SecurityException .NET Framework; pemeriksaan lama hanya mengenali kode Win32 5. Tidak ada bukti perolehan akses administratif. Di repositori, probe diperbaiki agar memverifikasi keberadaan key lewat akses baca sebelum membedakan penolakan bertipe SecurityException atau UnauthorizedAccessException dari hasil lain. Perbaikan lolos parser, belum dieksekusi pada runtime.
- NOT TESTED untuk nama environment migrasi dan pemilihan UID 0 pada distro administrator karena kedua langkah berada setelah registry. Satu eksekusi lanjutan dengan skrip revisi memerlukan otorisasi tersendiri dan pemeriksaan ulang hash/ACL. Sebelum menilai negatif akses distro, pastikan referensi distro pemilik masih valid. NS-48 dan Quality Gate 04 HOLD, demikian juga commissioning MySQL. Pemeriksaan guest menunjukkan PID 0, unit inactive dan datadir kosong.

### Checkpoint 31 · principal Windows lulus; startup MySQL dihentikan

27 November 2026 pukul 22.50.49 WIB. Task Interactive/Limited atas TacticalAI-Dev selesai dengan exit 0. Launcher SHA-256 4C357C626AC0878A71998DB86EB042CDA9D8AA638B9F5791124D9CD4C0DA9860 dan probe 91E78F4EB04E5A18F3553A9560B8BECB10253519F498F7E63ECFDB37D988836D. Isi, pemilik, ACL, hash dan jalur kontrol diverifikasi sebelum eksekusi. PASS baca/tulis workspace; penolakan VHD, fixture dan direktori operator sintetis, direktori privat, serta handle tulis registry. Nama variabel database/migrasi yang dicakup probe tidak terdeteksi pada scope proses, user dan machine. Distro operator tidak tersedia bagi runtime; kontrol positif dari pemilik menghasilkan UID 0.

- PASS inisialisasi MySQL 8.0.46 dengan --initialize, akun OS mysql dan konfigurasi khusus. UUID dalam auto.cnf adalah 6e8efdbd-ea7a-11f1-80d4-00155de70785. Datadir ext4 mysql:mysql 0700. Log bootstrap dipindahkan ke direktori administrator 0700 dengan file root:root 0600.
- FAIL pemeriksaan gabungan UID, capabilities, NoNewPrivileges dan umask pada startup aktual. Pemeriksaan executable /usr/sbin/mysqld berhasil sebelum kegagalan. Nilai masing-masing field pada saat kegagalan tidak direkam. Unit langsung dihentikan. Dalam uji terpisah tanpa akses database, binary yang sama mengubah umask 0077 menjadi 0026; UID 999, capabilities nol dan NoNewPrivileges=1.
- PASS pada uji binary offline dengan SystemCallFilter=~umask:EPERM: umask tetap 0077, NoNewPrivileges=1, CapEff nol. Template dan unit terpasang memuat pembatas yang sama; systemd-analyze verify lulus. Validasi pascastartup untuk unit revisi masih NOT TESTED.
- HOLD rotasi bootstrap, verifikasi UUID/SQL, listener aktual, akses negatif jaringan serta grants. Belum ada kueri SQL atau provisioning. Setelah penghentian, MainPID=0 dan port 3316 tanpa listener di guest maupun Windows. Provider Get-NetNatStaticMapping melaporkan Invalid class; penilaian eksposur LAN/internet saat aktif tetap terbuka. NS-48 dan Quality Gate Tahap 04 HOLD.

### Checkpoint 32 · commissioning terkendali, 27 November 2026

**Prasyarat PASS.** Byte unit dan cnf terpasang sama dengan checkpoint 31. Unit tanpa drop-in, service mysql:mysql, validasi unit dan konfigurasi lulus, datadir existing ext4 dan UUID sesuai. Linux/Windows tanpa listener DB sebelum start, portproxy Windows kosong. Timer penghentian independen aktif sebelum startup. Datadir digunakan kembali.

| Kontrol aktual | Bukti pada PID 378 |
|---|---|
| Executable | /usr/sbin/mysqld; MainPID sama pada awal dan akhir pemeriksaan |
| UID | real/effective/saved/filesystem semuanya 999 |
| GID | real/effective/saved/filesystem semuanya 989 |
| NoNewPrivileges | NoNewPrivs=1 |
| Effective capabilities | CapEff=0; CapPrm, CapInh, CapAmb juga nol |
| Bounding set | CapBnd=0 |
| Umask | /proc/378/status menunjukkan 0077 saat melayani koneksi |
| Syscall | SystemCallFilter=~umask:EPERM; proses dalam mode seccomp 2 dengan 8 filter. Umask tetap 0077 setelah startup dan koneksi SQL. Pengamatan ini melengkapi probe binary terpisah pada checkpoint 31. |
| ProtectSystem | strict, root filesystem read-only pada mount namespace PID |
| ProtectHome | /home, /root dan /run/user read-only serta mode 000 |
| PrivateTmp | /tmp dan /var/tmp pada namespace proses memiliki identitas berbeda dari direktori induknya |
| PrivateDevices | /dev terpisah; probe tidak menemukan block device pada entri langsung /dev |
| Filesystem writable | datadir, tmp, log dan runtime service masing-masing mount rw dengan UID 999, GID 989, mode 0700 |
| Datadir | /var/lib/tactical-ai/mysql/ pada ext4, mysql:mysql 0700 |

**SQL PASS.** Rotasi kredensial bootstrap dan autentikasi ulang lewat socket privat berhasil. File klien administrator root:root 0600 dalam direktori 0700. UUID SQL 6e8efdbd-ea7a-11f1-80d4-00155de70785 identik dengan auto.cnf. Versi 8.0.46-0ubuntu0.24.04.5, akun efektif root@localhost, port 3316, bind 127.0.0.1, lower_case_table_names=0, utf8mb4/utf8mb4_0900_ai_ci. SQL mode berisi ONLY_FULL_GROUP_BY, STRICT_TRANS_TABLES, NO_ZERO_IN_DATE, NO_ZERO_DATE, ERROR_FOR_DIVISION_BY_ZERO, NO_ENGINE_SUBSTITUTION. local_infile=0 dan secure_file_priv=NULL. Kueri read-only yang mengurutkan dan mengagregasi 256 baris sintetis lulus. Jumlah schema aplikasi nol. Log sejak startup sampai pemeriksaan SQL: nol ERROR, satu warning MY-010068 untuk CA self-signed, tanpa pesan EPERM/umask.

**Jaringan lokal.** ss mengaitkan tepat satu endpoint TCP 127.0.0.1:3316 dengan PID MySQL. Windows hanya mendengarkan pada 127.0.0.1:3316 melalui wslrelay; TCP loopback IPv4 berhasil. Dari guest, tujuan eth0 lokal menolak dan alamat LAN/adaptor Windows tidak tersambung. Dari Windows, IPv6 loopback, alamat guest, Wi-Fi IPv4/global IPv6/link-local serta adaptor WSL tidak tersambung. Profil Windows Firewall aktif dengan inbound default Block. Pemeriksaan terbatas ke alamat milik host dan guest. Provider NetNatStaticMapping tidak tersedia (Invalid class). Uji perimeter dari perangkat LAN independen atau internet belum dilakukan.

**Uji negatif dan akhir sesi.** Permintaan UAC untuk menjadwalkan client dari sesi TacticalAI-Dev dibatalkan; task uji TCP itu belum berjalan. Status runtime Windows NOT TESTED. Client Linux 8.0.46 menolak opsi --no-login-paths sebelum koneksi. Pengujian diperbaiki dengan environment kosong, home dan lokasi login-file yang tidak ada serta --no-defaults dan --skip-password, tanpa membaca profil pengguna. Startup terbatas kedua menjalankan kembali seluruh kontrol aktual pada PID 578, UUID SQL sama, dan user OS nobody dengan identitas SQL fiktif mendapat ERROR 1130 lewat TCP loopback. Pada kedua startup total nol error log, dua warning MY-010068 dan nol pesan EPERM/umask. Unit dihentikan normal; MainPID=0, Result=success dan nol listener 3316 di kedua sisi. Matriks persetujuan lokal disiapkan di provisioning-approval.md. Eksekusi provisioning, migration dan seed belum disetujui. NS-48, D.3B/D.7A dan Quality Gate 04 HOLD.


### Checkpoint 33 · keputusan provisioning bersyarat

27 November 2026. UUID, versi, identitas root@localhost, port, casing, charset/collation dan hardening service pada PID 693 lulus. TCP dari TacticalAI-Dev Interactive/Limited pada 23.06.22 WIB mencapai MySQL melalui 127.0.0.1:3316 dan menerima ERROR 1130 dengan identitas SQL fiktif tanpa password. Percobaan pertama ditolak Windows pada lokasi binary. Salinan client dan dua DLL di direktori control baca-saja cocok hash dengan media lokal. ACL media administrator tidak diubah. Linux mysqld dan Windows wslrelay hanya listen di loopback pada port ini, portproxy kosong, ketiga profil firewall berstatus aktif/default inbound Block. Perangkat LAN independen tidak tersedia menurut Direktur; LAN independen dan WAN NOT TESTED. Tidak ada scan eksternal.

Akun OS lokal tai-mig-os terkunci, non-login, UID 997/GID 988, hanya grupnya sendiri. ACL baru memberi operator search-only pada /etc/tactical-ai; vault migration di ext4 milik operator, mode 0700. Fixture 0600 terbaca operator dan ditolak EACCES untuk mysql dan nobody. Fixture dihapus; vault kosong. Pada proses operator dengan NoNewPrivileges=1 dan capability bounding set kosong, status binfmt_misc tidak valid untuk guard, sedangkan handler WSLInterop melaporkan enabled dan interpreter /init. File status merupakan mount tmpfs WSL binfmt-status-lock dan bukan status kernel yang dapat diterima. Hasil aktual guard tetap HOLD. Ini tidak membuktikan eksekusi Windows berhasil.

SQL read-only mengonfirmasi nol dari tiga schema dan nol dari tujuh akun target. Tidak ada kredensial migrasi. D.3B/NS-48 aktual, grants dan operasi negatif lintas akun NOT TESTED. Tujuh tes CLI/guard lokal dan satu tes envelope terenkripsi dengan deteksi manipulasi lulus. Tes envelope memakai byte sintetis; backup/restore database aktual NOT TESTED. D.7A HOLD untuk schema target, hak aktual, backup/restore dan metadata rekonsiliasi. Status historis 29/29 source dan 23/29 ledger dipertahankan. Lihat provisioning-approval.md untuk paket keputusan bersyarat. Akhir sesi service inactive, PID 0 dan port 3316 bebas.


### Checkpoint 34 · provisioning bertahap dan D.3B

27 November 2026. UUID 6e8efdbd-ea7a-11f1-80d4-00155de70785, root@localhost, port 3316, ext4 dan lower_case_table_names=0 dikonfirmasi sebelum DDL. Pemeriksaan hardening lulus pada PID 418. MySQL/relay masing-masing satu listener loopback; portproxy kosong dan ketiga profil Windows Firewall aktif dengan inbound default Block. LAN independen dan WAN tetap NOT TESTED sesuai keputusan Direktur.

- **A PASS.** tactical_education_dev, tactical_education_test dan tactical_education_stg memiliki default utf8mb4 / utf8mb4_unicode_ci. Sesudah uji negatif, total tabel tetap nol.
- **B PASS untuk cakupan tersedia.** Lima user SQL terautentikasi sebagai nama tepat @127.0.0.1 dan memeriksa UUID. SHOW GRANTS raw diverifikasi sebagai himpunan eksak: dua app dan tai_test memperoleh SELECT/INSERT/UPDATE/DELETE pada pola schema sendiri dengan underscore di-escape; dua seed hanya USAGE. Tidak ada GRANT OPTION. USE dan SELECT DATABASE() sesuai target untuk tiga peran DML. Seluruh seleksi lintas-schema ditolak 1044; seed belum dapat memilih schema sampai grant tabel diterbitkan. CREATE TABLE ... LIKE sumber fiktif yang tidak ada ditolak pada pemeriksaan CREATE, kode 1142, untuk ketiga peran DML. EXPLAIN DELETE ditolak 1142 untuk kedua seed, tanpa menjalankan DELETE. DML terhadap row aktual dan hak SELECT/INSERT seed menunggu objek yang disetujui.
- **Penyimpanan non-migrasi.** Lima UID OS terkunci/non-login, grup terpisah, direktori peran root:grup mode 0710 di /etc/tai-rehearsal-roles, file opsi root:grup 0640. Sebelum pembuatan password, diuji seluruh 25 kombinasi akses fixture (5 boleh, 20 ditolak) dan sepuluh penolakan direktori bootstrap/vault migrasi. Setiap akun dibuat locked dengan rahasia acak unik dan dibuka setelah konfigurasi grant; tidak ada URL migrasi dalam profil. Pengujian client dilakukan melalui UID masing-masing dengan environment bersih.
- **C HOLD.** Proses tai-mig-os aktual, UID 997/GID 988, grup tunggal, NoNewPrivs=1, CapEff=CapBnd=0. Operator membaca/menulis fixture 0600 pada vault 0700 ext4; fixture dibersihkan. Marker Windows tidak dapat dibaca atau ditulis melalui jalur drive standar; yang teramati hanya mount 9p driver internal. WSL_INTEROP, WSLENV dan marker sintetis tidak ditemukan dalam environment proses uji. Salinan hostname.exe pada guest mengembalikan exit 1 dengan timeout vsock internal WSL. Operator dapat membaca file status, tetapi isinya merupakan mount tmpfs binfmt-status-lock. Dalam mount namespace privat administrator, bind read-only nonrekursif atas binfmt_misc mengonfirmasi filesystem asli dan status enabled, handler WSLInterop enabled dengan interpreter /init. Verifikasi ini hanya membaca metadata. Tidak ada perubahan registrasi kernel. Guard tetap fail-closed, SQL mengonfirmasi kedua akun migrasi absen. Alternatif: lingkungan operator khusus dengan penolakan PE yang dapat dibuktikan dan metadata autentik; bila WSL bersama tidak dapat memberikannya, ajukan guest Linux terisolasi milik operator tanpa interop/drive bersama. Alternatif tersebut memerlukan keputusan arsitektur dan uji negatif ulang sebelum penerbitan kredensial.
- **Backup pra-migration PASS untuk capture dan integritas.** Dump aktual ketiga schema kosong, tanpa baris aplikasi, diambil dengan mysqldump. Plaintext dalam memori 2031 byte, SHA-256 17686a03263e5284a5b7f2db289491b42a18f38c576e4ef60b52fe5f7aca53c3. Envelope TAIDUMP1 AES-256-GCM, 2067 byte, SHA-256 f2cc502aeb19eae42ce981db0680bfc18c980837632de19cb3ed9b0b069dcf4d. Artefak /root/tai-backup-cp34/empty-schemas.enc, key terpisah /root/tai-backup-keys-cp34; direktori 0700 dan file privat. Dekripsi dari file tersimpan identik dengan dump, perubahan tag ditolak. Durasi capture dan verifikasi 18 ms. Restore database, konsistensi data hasil restore dan waktu pemulihan NOT TESTED.
- **D.7A HOLD.** Bukti target/schema kosong dan backup sudah ada. Grants operator aktual, restore terisolasi, metadata produksi tersanitasi serta keputusan untuk enam checksum historis belum tersedia. Risiko casing dan default TEXT ada pada migration-reconciliation.md. Tidak mensyaratkan migration sudah dijalankan untuk gate pra-migration. Seed-lite dan batch migration tetap memerlukan persetujuan khusus. NS-48/Tahap 04 HOLD. Akhir sesi unit inactive, MainPID=0, port 3316 bebas di Windows dan guest.
