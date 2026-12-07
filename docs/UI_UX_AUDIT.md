# Audit UI/UX Tactical Education

**Tanggal:** 7 Desember 2026
**Cakupan:** perubahan frontend dan CSS; tidak mengubah database, API, autentikasi, hak akses, isi soal, timer, sesi, penilaian, atau alur ujian.

## Ringkasan

- Token warna dipusatkan di `frontend/src/index.css`; dark mode menggunakan navy `#0B1120`, surface `#111827`/`#1E293B`, border `#334155`, dan teks terang.
- Tema pilihan tetap berlaku di halaman pemilihan mode kecermatan. Setelah mulai, tema sementara berubah terang selama permintaan/countdown, sesi, jeda, dan hasil awal; preferensi pengguna tetap tersimpan dan kembali berlaku setelah tes berakhir atau dibatalkan. Rute mulai latihan/tryout dan Live Quiz tetap memakai override terang.
- Perbaikan tampilan mencakup navigasi, tombol dan kartu bersama, formulir, tabel pengguna admin, panel countdown, preview dan overlay kecermatan, format matriks matematika, serta preview gambar carousel admin.
- Efek glow/blur/transparansi dan gerakan hover dikurangi. Baris tabel yang terkunci dan hover tabel mendapat warna khusus dark mode.
- Panggung Live Quiz (`.lq-stage`) masih menggunakan latar navy yang disengaja oleh stylesheet Live Quiz. Rute mengaktifkan tema terang dan panel form join berpermukaan terang, tetapi latar panggung tidak ikut menjadi terang; ini perlu disepakati bila seluruh panggung juga harus terang.

## Verifikasi yang dilakukan

- `npm run build` — **lulus**. Peringatan non-blocking: data Browserslist usang dan bundle utama melebihi 750 kB.
- `git diff --check` — **lulus**, tanpa masalah whitespace.
- `npm run lint` — **gagal**: 38 error dan 1 warning pada beragam file frontend, termasuk aturan React Hooks/Fast Refresh dan variabel tak terpakai. Audit ini tidak mengubah logika untuk mengatasi temuan tersebut.
- Browser: halaman login diperiksa dalam dark dan light mode pada viewport aktual **1936 × 1246**; kedua mode tidak overflow horizontal, dan placeholder/input memakai warna kontras yang sesuai.
- Browser: `/live/join` diperiksa dengan preferensi tersimpan `dark`. Tema aktif pada rute berubah ke `light`, sedangkan nilai tersimpan tetap `dark`; tidak ada overflow horizontal atau error console pada pemeriksaan ini.
- Sebelumnya, beranda juga diperiksa pada **1000 × 700** dalam dark dan light mode tanpa overflow horizontal atau error console.

## Batas verifikasi

- Browser yang tersedia tidak menyediakan emulasi/ubah viewport. Ukuran 360, 390, 768, 1024, 1280, 1366, 1920, dan 2560 px belum diuji langsung; responsivitas pada ukuran tersebut hanya ditinjau dari breakpoint CSS.
- Rute admin dan ujian yang memerlukan login dialihkan ke `/auth/login`; tidak ada akun admin/member yang tersedia. Karena itu hover tabel Super Admin, form admin Live Quiz, preview kecermatan, countdown/overlay kecermatan, matriks pada soal aktif, carousel admin, dan alur pengembalian tema setelah tes belum diverifikasi secara visual pada halaman terlindungi.
- Tidak ada jawaban ujian, perubahan data, atau aksi yang mengubah sesi yang dikirim selama audit.

## Screenshot

Screenshot baseline login terang yang tersedia di workspace berasal dari arsip sebelum audit. Screenshot hasil browser disimpan di `docs/ui-audit/captures/`.

| Tampilan | Baseline | Hasil audit |
|---|---|---|
| Login terang | [SS/Landing Page — login](../SS/Landing%20Page/screencapture-localhost-5173-auth-login-2025-12-24-23_43_22.png) | [login-light-after.jpeg](ui-audit/captures/login-light-after.jpeg) |
| Login gelap | Tidak ada baseline gelap untuk rute ini | [login-dark-after.jpeg](ui-audit/captures/login-dark-after.jpeg) |
| Live Quiz join | Tidak ada baseline pada arsip screenshot | [live-join-after.jpeg](ui-audit/captures/live-join-after.jpeg) |

Screenshot hasil audit diambil pada viewport browser aktual **1936 × 1246**. Screenshot beranda dark/light dari pengujian terdahulu berada pada cache browser OpenCode, bukan disalin ke dokumen ini.

## File frontend yang termasuk perubahan audit

- **Tema dan gaya bersama:** `frontend/src/index.css`, `frontend/tailwind.config.js`, `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/components/common/{BackgroundAtmosphere,ThemeProvider,ThemeToggle,themeContext,useTheme}.ts*`.
- **Layout dan navigasi:** `frontend/src/layouts/{AdminLayout,AuthLayout,DashboardLayout,PublicLayout}.tsx`, `frontend/src/components/admin/{AdminSidebar,AdminTopbar}.tsx`, `frontend/src/components/dashboard/{DashboardSidebar,DashboardTopbar,MemberBottomNav}.tsx`, `frontend/src/components/navigation/Navbar.tsx`.
- **Komponen ujian/kecermatan dan UI dasar:** `frontend/src/components/dashboard/{CermatExamOverlay,CermatModePreview,ExamCountdownModal,ExamFullscreenGateModal,ExamMathText,ExamQuestionOptions,ExamReviewQuestions,ExamTakingOverlay}.tsx`, `frontend/src/components/admin/{ExamSetFormUi,ExamSetFormHelpers}.ts*`, `frontend/src/components/ui/{button,card}.tsx`, `frontend/src/utils/examText.ts`.
- **Halaman dashboard dan admin:** `frontend/src/pages/dashboard/{CermatPage,ExamPracticePage,ExamTryoutPage,PracticePage,TryoutPage}.tsx`, `frontend/src/pages/admin/{AdminKecermatanPage,AdminLandingPage,AdminPracticePage,AdminTryoutsPage,AdminUsersPage,AdminWordConverterPage}.tsx`, `frontend/src/pages/public/HomePage.tsx`.
- **Live Quiz:** `frontend/src/features/live-quiz/{live-quiz.css,admin/SettingsForm.tsx,admin/StartSessionDialog.tsx,host/LiveHostPage.tsx}`.

Daftar ini mencakup frontend saja. Working tree juga berisi perubahan backend dan dokumentasi lain yang berada di luar cakupan audit UI; perubahan tersebut tidak dibuang atau diubah dalam tahap audit ini.

## Backup

Backup checkpoint frontend: `C:\Users\user\AppData\Local\Temp\opencode\tactical-education-ui-checkpoint-2026-12-07.zip`.
