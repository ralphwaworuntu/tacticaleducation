# TAI-RDR-V1 · Addendum operasional Tahap 04

## Keputusan checkpoint 34 · rehearsal lokal

Direktur menunda uji koneksi dari perangkat LAN independen dan perimeter internet sebagai prasyarat provisioning lokal. Keduanya NOT TESTED. Pengecualian berlaku dengan data fiktif, dua listener loopback, firewall Windows aktif, tanpa forwarding eksternal atau perubahan eksposur. Portproxy host kosong; aturan router upstream belum diverifikasi independen. Ulangi pemeriksaan lokal jika konfigurasi berubah. Keputusan ini tidak mencakup deployment produksi atau kelulusan Tahap 04.

Provisioning dipisah menjadi A (schema), B (akun non-migrasi) dan C (akun migrasi). A dan B terlaksana. Hak tabel seed ditunda sampai objek dan batch direview. C ditahan karena verifikator administrator membaca status kernel asli dan handler WSLInterop masih enabled. Kegagalan satu percobaan eksekusi PE pada token operator tidak menjamin penolakan oleh kebijakan kernel. Tetap gunakan guard yang menolak kondisi tersebut.

27 November 2026, keputusan Direktur setelah checkpoint 25. Berlaku pada rehearsal lokal dengan data fiktif.

- Pertahankan WSL2 dan TacticalAI-Ubuntu-24.04. Direktur menerima hardening systemd, pembatas filesystem, akun service terkunci, pembatas jaringan dan akses minimum sebagai kontrol kompensasi AppArmor untuk ruang lingkup ini. Risiko sisa mencakup kompromi principal administrator, akses pemilik distro sebagai root, dan efektivitas aktual konfigurasi service. Production memerlukan keputusan tersendiri.
- Pisahkan administrator tepercaya, operator migrasi terbatas dan runtime Windows TacticalAI-Dev. Password runtime hanya diisi Direktur melalui Windows. Worktree administratif bergantung pada metadata Git di profil administrator. Runtime memakai direktori dan repositori sendiri di profil runtime; transfer hanya source terpilih dari checkpoint tepercaya. Hindari Git alternates, worktree tertaut, hooks bersama, shared node_modules, vault dan arsip riwayat penuh. Jalankan editor dan alat runtime dari login standard user. Tinjau perubahan sebelum memakai salinan apa pun sebagai administrator.
- Rollback akun secara bertahap dengan menonaktifkan hanya akun baru setelah persetujuan, mempertahankan profil dan pekerjaan untuk pemulihan. Cleanup data dan penghapusan akun memerlukan keputusan terpisah. Semua ACL fixture baru dibatasi ke administrator, SYSTEM dan pemilik. Akun existing tetap memakai konfigurasi sebelumnya.
- Inisialisasi memerlukan bukti pemisahan principal. Setelah startup, periksa kontrol aktual dan hentikan hanya tai-mysql.service jika ada kegagalan. Provisioning database dan akun aplikasi tetap menunggu persetujuan khusus.
