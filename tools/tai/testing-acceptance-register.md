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
