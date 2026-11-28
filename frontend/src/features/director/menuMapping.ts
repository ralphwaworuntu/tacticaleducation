/**
 * Pemetaan 29 menu TACTICAL AI OFFICE ke modul Website Management (Admin existing).
 * Prinsip: tidak ada tabel, data, atau fungsi ganda. Menu AI membuka modul existing yang sama
 * (sumber data dan hak akses backend yang sama). Menu tanpa padanan existing murni lapisan AI
 * dan tetap berstatus belum dibangun.
 */
export type MenuSource = { label: string; to: string };
export type MenuMapping = { sources: MenuSource[]; note: string };

const A = (label: string, to: string): MenuSource => ({ label, to });
const users = A('Manajemen User', '/admin/users');
const commerce = A('Paket & Transaksi', '/admin/commerce');
const activation = A('Aktivasi Membership', '/admin/activation');
const monitoring = A('Monitoring Member', '/admin/monitoring');
const reporting = A('Reporting', '/admin/reporting');
const converter = A('Konversi Word → CSV', '/admin/word-converter');
const landing = A('Landing Content', '/admin/landing');

export const MENU_MAPPING: Record<string, MenuMapping> = {
  'akun-tutor': { sources: [users], note: 'Akun dan peran Tutor dikelola pada Manajemen User (peran TUTOR).' },
  'akun-siswa': { sources: [users, monitoring], note: 'Data siswa tetap satu sumber: Manajemen User dan Monitoring Member.' },
  'paket-siswa': { sources: [commerce, activation], note: 'Paket, transaksi, dan aktivasi membership existing dipakai langsung.' },
  jadwal: { sources: [], note: 'Sumber: Portal Tutor (Jadwal Pembelajaran). Tabel jadwal belum ada; saat ini data SIMULASI.' },
  absensi: { sources: [monitoring], note: 'Sumber: Portal Tutor (Absensi Siswa, data SIMULASI) dan Monitoring Member.' },
  'laporan-harian': { sources: [reporting], note: 'Sumber: Pengajuan Laporan Portal Tutor (SIMULASI) dan Reporting existing.' },
  dokumentasi: { sources: [], note: 'Sumber: Dokumentasi Kegiatan Portal Tutor (SIMULASI). Penyimpanan berkas menunggu paket database.' },
  materi: { sources: [A('Materi Belajar', '/admin/materials')], note: 'Memakai modul Materi Belajar existing dan datanya.' },
  'bank-soal': {
    sources: [A('Tryouts & Tes', '/admin/tryouts'), A('Latihan & Tugas', '/admin/practice'), converter, A('Kecermatan', '/admin/kecermatan')],
    note: 'Bank soal adalah data Tryouts, Latihan, dan Kecermatan existing; tidak ada bank soal kedua.',
  },
  'live-quiz': {
    sources: [A('Dashboard Live Quiz', '/admin/live-quiz'), A('Kuis Saya', '/admin/live-quiz/kuis'), A('Riwayat & Laporan', '/admin/live-quiz/riwayat'), A('Pengaturan Live Quiz', '/admin/live-quiz/pengaturan')],
    note: 'Memakai modul Live Quiz existing (kuis, sesi, riwayat, laporan).',
  },
  evaluasi: { sources: [reporting, A('Ranking', '/admin/ranking'), monitoring], note: 'Evaluasi dihitung dari hasil tryout, latihan, dan kecermatan existing.' },
  keuangan: { sources: [commerce, activation, reporting], note: 'Keuangan membaca transaksi dan laporan existing. Pencatatan tetap di Paket & Transaksi.' },
  'creative-studio': { sources: [landing], note: 'Aset visual dipublikasikan melalui Landing Content existing.' },
  'konten-sosial': { sources: [landing, A('Pengumuman', '/admin/announcements')], note: 'Konten publik memakai Landing Content dan Pengumuman existing.' },
  'master-template': { sources: [converter], note: 'Format dokumen soal memakai Konversi Word → CSV existing.' },
  'pusat-dokumen': { sources: [converter, A('Materi Belajar', '/admin/materials')], note: 'Dokumen akademik berada pada Materi Belajar dan Konversi Word existing.' },
  monitoring: { sources: [A('Monitoring Sistem', '/admin/system-monitoring')], note: 'Halaman monitoring sistem existing (rute tersembunyi pada menu Admin) dipakai langsung.' },
  keamanan: { sources: [users, A('Kontrol Ujian', '/admin/exam-control')], note: 'Akun, peran, dan kontrol ujian existing; riwayat aktivitas AI belum dibangun.' },
  pengaturan: {
    sources: [landing, A('Kontrol Ujian', '/admin/exam-control'), A('Pengaturan Live Quiz', '/admin/live-quiz/pengaturan'), A('Kalkulator', '/admin/calculators')],
    note: 'Pengaturan existing tetap satu tempat: Website Management.',
  },
};
