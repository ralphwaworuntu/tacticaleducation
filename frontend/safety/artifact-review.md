# Pemeriksaan artefak lokal

Build staging memakai origin HTTP dan WebSocket numerik yang ditetapkan di local-network.mts. Pemeriksaan menolak URL eksternal baru, nama file yang belum dikenal, symlink, serta pola rahasia yang terdeteksi. CSP membatasi resource browser. Pemeriksaan statis dan tes sintetis belum membuktikan isolasi egress mesin.

## Bukti untuk literal JavaScript

reviewed-url-sites.json mengikat setiap pengecualian pada SHA-256 seluruh chunk, baris dan kolom UTF-16 keluaran, literal yang cocok, lokasi source dan fungsi pemakaiannya. Baris dihitung dari satu dan kolom dari nol. Nama domain saja tidak dapat memberi pengecualian.

- React DOM dan React Router memasukkan tautan dokumentasi ke pesan galat atau peringatan. Radix Dialog dan Socket.IO melakukan hal yang sama. Tidak ada anchor atau request di call site yang direview.
- React DOM, Sonner, Lucide dan KaTeX memakai URI standar sebagai namespace DOM/SVG/MathML, perbandingan namespace, atau nilai atribut xmlns. Pada SVG tersendiri, pengecualian hanya berlaku pada deklarasi namespace SVG dan XLink yang tepat.
- React Router menggunakan localhost sebagai basis parsing URL relatif, lalu memilih origin browser. Axios menyimpan origin fallback untuk lingkungan non-browser. API aplikasi tetap memakai origin eksplisit sendiri.
- Zod memanggil konstruktor URL untuk memeriksa sintaks IPv6. Tiga URI JSON Schema adalah nilai metadata $schema.
- AdminWordConverterPage menampilkan petunjuk dan placeholder gambar. LiveHostPage menampilkan contoh alamat LAN sebagai teks bantuan. Tautan bantuan bukan izin untuk mengaktifkan LAN.
- Empat template CSV sekarang memakai aset lokal. Tautan dinamis dari data dibatasi pada origin frontend dan backend aktif. Pemakaian API, media, unduhan dan navigasi dalam dua origin tersebut dipertahankan.
- Tidak ditemukan literal CDN atau endpoint API eksternal aktif pada bundel yang direview. Hasil ini berlaku untuk build tersebut.
- Alumni.png memuat tiga deklarasi namespace pada chunk iTXt XML:com.adobe.xmp. Pengecualian hanya pada byte gambar yang direview dan tiga atribut xmlns tersebut. Font KaTeX harus identik byte dengan file distribusi yang sesuai. Tabel name TTF menyimpan URL lisensi SIL Open Font License pada record 13 dan 14; renderer membaca metadata font tanpa mengambil URL lisensi.

## Review ketika chunk berubah

Dua belas raster referensi Cermat lama memiliki ekstensi PNG dan payload JPEG. Scanner memeriksa signature JPEG, penanda akhir, nama yang tepat dan kesamaan byte dengan aset sumber. URL eksternal tetap ditolak di dalam raster itu.

1. Jalankan build lokal biasa dan build kedua dengan sourcemap tersembunyi di direktori analisis lokal. Simpan peta di luar dist yang diterima.
2. Bandingkan byte chunk sebelum memakai peta. Telusuri setiap literal ke source dan dependency lockfile, termasuk sink dan pemakai nilainya. Tolak request, import, redirect, navigasi atau media eksternal aktif.
3. Rekam hanya call site inert yang sudah diperiksa. Jangan menerbitkan peta atau menyetujui seluruh host. Jalankan ulang scanner, kasus negatif untuk penggunaan ulang literal yang sama, dan tes terhadap artefak aktual.
4. Jalankan scanner staging dan pemeriksaan migrasi sebelum checkpoint lokal.
