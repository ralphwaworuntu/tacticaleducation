# Strategi branch rilis produksi · 28 November 2026

Status: rencana. Versi rilis final belum dibuat. Tidak ada push, merge atau deployment tanpa persetujuan Direktur.

## Prinsip
- `tacticaleducation-main` hanya referensi (read-only). Pengembangan tetap di `tactical-ai-office-dev`.
- Branch rilis hanya membawa fitur produk dan konfigurasi yang kompatibel dengan hosting Linux. Pengaman development tetap ada di branch dev dan tidak dihapus.
- Basis rilis: `df7ef88` (origin/main; memuat perbaikan polling Live Quiz dan merupakan superset snapshot produksi `f4f5649`). Branch `safeguard/live-quiz-20261127` (`4489167`) tidak dipakai karena belum diuji.

## Langkah (setelah Direktur menyetujui)
1. Buat branch `release/tai-office-<tanggal>` dari `df7ef88` di worktree terpisah.
2. Terapkan kategori **product** dari dev (`node tools/tai/release/plan.cjs` mencetak daftar). Terapkan patch kategori **mixed** sesuai `manifest.json` (`mixedPatches`).
3. Jangan bawa kategori **guard** dan **local-only**; file guard tetap versi `df7ef88`.
4. Salin migration `20261128090000_add_director_tutor_roles` apa adanya. Jangan ubah 29 migration historis atau `migration_lock.toml`.
5. Gerbang sebelum PR: `plan.cjs` lulus (tidak ada file belum terklasifikasi, tidak ada `127.0.0.1`, `localhost`, path Windows atau `TAI_*` pada file product); `git diff df7ef88 -- backend/prisma/migrations` hanya menambah migration role; tidak ada file existing yang dihapus (`git diff --diff-filter=D df7ef88` kosong); build backend dan frontend di Linux/CI; uji unit.
6. Bukti Live Quiz utuh: `git diff df7ef88 -- backend/src/modules/live-quiz frontend/src/features/live-quiz` hanya berisi `HOST_ROLES` pada `liveGateway.ts`.
7. Sebelum deployment: uji migration pada salinan database terisolasi, backup dan uji restore, pemeriksaan integritas data (jumlah baris, hash password tidak berubah), rekonsiliasi enam checksum historis.

## Titik konfigurasi dev vs rilis
| File | Dev | Rilis |
|---|---|---|
| `frontend/src/lib/api.ts` | origin loopback tetap, `E_BROWSER_ORIGIN` | versi `df7ef88` |
| `backend/src/app.ts` | `trust proxy false`, CORS satu origin | versi `df7ef88` (di balik reverse proxy) |
| `backend/src/server.ts` | listen `127.0.0.1` | versi `df7ef88` |
| `backend/src/config/prisma.ts` | koneksi hanya lewat guard | versi `df7ef88` (`DATABASE_URL` dari `.env` server) |
| `backend/src/config/env.ts` | profil Windows `%LOCALAPPDATA%` | versi `df7ef88` |
| `backend/package.json` | skrip diarahkan ke `safety/command.cjs` | versi `df7ef88` |
| `backend/prisma/seed.ts` | dinonaktifkan | baseline + `assertSeedAllowed`; tidak dijalankan di produksi |
| `frontend/src/lib/media.ts` (`getAssetUrl`) | tautan lokal | versi `df7ef88` |
| `frontend/index.html`, `vite.config.ts` | tanpa font eksternal dan PWA | versi `df7ef88` (PWA dan manifest tetap) |
| `frontend/public/*` | template CSV dan halaman preview diubah | versi `df7ef88` |
| `liveGateway.ts` | origin ketat | origin `df7ef88` + `HOST_ROLES` |
| `LoginPage.tsx` | WhatsApp dinonaktifkan | redirect per peran + WhatsApp asli |

## Larangan tetap
Seed dev, `migrate reset`, `migrate dev`, `db push`, `DROP`, `TRUNCATE` dan penggantian database atau file upload produksi dilarang pada produksi. Lihat `.cursor/rules/tai-data-preservation.mdc`.
