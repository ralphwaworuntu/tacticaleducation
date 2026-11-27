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
