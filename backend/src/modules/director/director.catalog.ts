// Katalog statis Director Command Center (Blueprint X, XIII dan SOP-V1).
// Modul murni: tanpa impor, tanpa database, tanpa dotenv. Aman untuk tes unit.

export const MENU_GROUPS = [
  { id: 'executive', label: 'Executive' },
  { id: 'administration', label: 'Administration' },
  { id: 'academic', label: 'Academic' },
  { id: 'finance', label: 'Finance' },
  { id: 'creative', label: 'Creative' },
  { id: 'document', label: 'Document & Approval' },
  { id: 'system', label: 'System & Supervision' },
] as const;

export type MenuGroupId = (typeof MENU_GROUPS)[number]['id'];
/** ACTIVE = berfungsi; PLANNED = belum dibangun (jangan ditampilkan seolah aktif). */
export type MenuAvailability = 'ACTIVE' | 'PLANNED';

export type DirectorMenu = {
  no: number;
  slug: string;
  title: string;
  group: MenuGroupId;
  blueprint: string;
  stage: string;
  availability: MenuAvailability;
};

const m = (
  no: number, slug: string, title: string, group: MenuGroupId, blueprint: string, stage: string,
  availability: MenuAvailability = 'PLANNED',
): DirectorMenu => ({ no, slug, title, group, blueprint, stage, availability });

export const DIRECTOR_MENUS: readonly DirectorMenu[] = [
  m(1, 'kantor-ai', 'Virtual AI Office', 'executive', 'X', '11', 'ACTIVE'),
  m(2, 'ai-manager', 'AI Manager', 'executive', 'II, III, XIII', '07'),
  m(3, 'personel-ai', 'Manajemen Personel AI', 'executive', 'II, III', '07'),
  m(4, 'task', 'Task Management', 'executive', 'II, XIII', '07'),
  m(5, 'akun-tutor', 'Manajemen Akun Tutor', 'administration', 'IV, V', '06, 08'),
  m(6, 'akun-siswa', 'Manajemen Akun Siswa', 'administration', 'IV, V', '06, 08'),
  m(7, 'paket-siswa', 'Pengaturan Paket Siswa', 'administration', 'IV, VII', '06, 09'),
  m(8, 'jadwal', 'Jadwal Pembelajaran', 'administration', 'V', '08'),
  m(9, 'absensi', 'Absensi', 'administration', 'V', '08'),
  m(10, 'laporan-harian', 'Laporan Kegiatan Harian', 'administration', 'VI', '08'),
  m(11, 'dokumentasi', 'Dokumentasi dan Arsip', 'administration', 'VI', '08'),
  m(12, 'materi', 'Materi Pembelajaran', 'academic', 'VII', '09'),
  m(13, 'bank-soal', 'Bank Soal', 'academic', 'VII', '09'),
  m(14, 'live-quiz', 'Live Quiz', 'academic', 'VII', '09'),
  m(15, 'evaluasi', 'Evaluasi Siswa', 'academic', 'VII', '09'),
  m(16, 'keuangan', 'Keuangan', 'finance', 'VIII', '09'),
  m(17, 'creative-studio', 'Creative Studio', 'creative', 'XI', '12'),
  m(18, 'konten-sosial', 'Manajemen Konten Media Sosial', 'creative', 'XI', '12'),
  m(19, 'master-template', 'Master Template', 'document', 'IX', '08-12'),
  m(20, 'pusat-dokumen', 'Pusat Dokumen', 'document', 'IX', '08-12'),
  m(21, 'persetujuan', 'Pusat Persetujuan', 'document', 'II, XIII', '07'),
  m(22, 'token-budget', 'Token & Budget Management', 'system', 'II, XII', '07, 10'),
  m(23, 'analyst', 'Operational Analyst Control Center', 'system', 'III, XII', '10'),
  m(24, 'monitoring', 'Website & Server Monitoring', 'system', 'XII', '10'),
  m(25, 'riwayat-pengembangan', 'Riwayat Pengembangan Website', 'system', 'XII', '04-10'),
  m(26, 'rendering', 'Rendering Monitoring', 'system', 'IX, XI, XII', '12'),
  m(27, 'otomatisasi', 'Otomatisasi dan Penjadwalan', 'system', 'II, XII', '07, 10'),
  m(28, 'keamanan', 'Keamanan dan Riwayat Aktivitas', 'system', 'I, XII', '05, 10'),
  m(29, 'pengaturan', 'Pengaturan Sistem', 'system', 'I, XIII', '06-12'),
];

/** 14 status resmi, urutan tetap (Blueprint X). */
export const AI_STATUSES = [
  'Standby', 'Menerima tugas', 'Menunggu antrean', 'Berkoordinasi', 'Sedang bekerja',
  'Melakukan analisis', 'Melakukan rapat', 'Melakukan pemeriksaan', 'Melakukan revisi',
  'Menunggu persetujuan', 'Selesai', 'Terkendala', 'Anggaran terbatas', 'Nonaktif',
] as const;
export type AiStatus = (typeof AI_STATUSES)[number];

export type AiPersonnel = {
  code: string;
  name: string;
  /** Nama karakter fiktif untuk tampilan; bukan data orang nyata. */
  persona: string;
  floor: 1 | 2 | 3 | 4 | 5;
  duty: string;
  menus: readonly number[];
};

/** 13 personel AI (Direktur manusia berada di luar hitungan). */
export const AI_PERSONNEL: readonly AiPersonnel[] = [
  { code: 'TAI-01', name: 'AI Manager', persona: 'Arga Pradipta', floor: 5, menus: [2, 3, 4],
    duty: 'Perencanaan, delegasi ke 11 personel, prioritas, biaya dan ketergantungan tugas.' },
  { code: 'TAI-12', name: 'AI Quality Control', persona: 'Laras Wibisono', floor: 5, menus: [20, 21],
    duty: 'Validasi deterministik dan substantif: kebenaran, format, akurasi dan hak akses.' },
  { code: 'TAI-13', name: 'AI Operational Analyst', persona: 'Maya Kusuma', floor: 5, menus: [22, 23],
    duty: 'Pengawasan independen kinerja, biaya, mutu dan kepatuhan; melapor langsung ke Direktur.' },
  { code: 'TAI-05', name: 'AI Pengembangan Materi', persona: 'Bima Santoso', floor: 4, menus: [12, 19, 20],
    duty: 'Modul, rangkuman, presentasi dan persiapan materi website.' },
  { code: 'TAI-06', name: 'AI Bank Soal & Standardisasi Dokumen', persona: 'Nadia Prameswari', floor: 4, menus: [13, 14, 19, 20],
    duty: 'Soal, opsi, kunci, pembahasan, cek duplikasi, serta format Word/CSV/tryout/quiz.' },
  { code: 'TAI-07', name: 'AI Evaluasi Siswa', persona: 'Rendra Mahendra', floor: 4, menus: [15],
    duty: 'Analisis akademik, jasmani, kecermatan, Live Quiz dan absensi.' },
  { code: 'TAI-09', name: 'AI Creative Designer & Video Editor', persona: 'Kirana Anggraini', floor: 3, menus: [17, 26],
    duty: 'Desain, storyboard, timeline, editing, rendering dan kolase.' },
  { code: 'TAI-10', name: 'AI Marketing', persona: 'Dewi Lestari', floor: 3, menus: [18],
    duty: 'Kalender konten, strategi, caption, hashtag dan analisis statistik.' },
  { code: 'TAI-08', name: 'AI Finance', persona: 'Fajar Nugraha', floor: 2, menus: [16],
    duty: 'Read-only: rekap, proyeksi, honor dan tunggakan. Tidak mencatat transaksi.' },
  { code: 'TAI-11', name: 'AI Developer', persona: 'Satria Wijaya', floor: 2, menus: [24, 25, 28],
    duty: 'Monitoring, analisis insiden, usulan teknis dan prompt Cursor. Bukan coding mandiri.' },
  { code: 'TAI-02', name: 'AI Sekretaris', persona: 'Citra Maharani', floor: 1, menus: [8, 27],
    duty: 'Jadwal, agenda, konflik tutor/waktu/tempat dan klon jadwal sebelumnya.' },
  { code: 'TAI-03', name: 'AI Administrasi', persona: 'Yudha Pratama', floor: 1, menus: [5, 6, 9, 11],
    duty: 'Biodata, daftar siswa, absensi, impor dan rekap.' },
  { code: 'TAI-04', name: 'AI Pelaporan & Hubungan Orang Tua', persona: 'Sinta Rahayu', floor: 1, menus: [10, 11],
    duty: 'Laporan harian I-VI, koordinasi dokumentasi dan draf pesan wali.' },
];

export const FLOORS = [
  { level: 5, name: 'Executive Center' },
  { level: 4, name: 'Academic Center' },
  { level: 3, name: 'TACTICAL AI CREATIVE STUDIO' },
  { level: 2, name: 'Finance & Technology Center' },
  { level: 1, name: 'Administration & Operational Center' },
] as const;

export type SnapshotStaff = {
  code: string;
  status: AiStatus;
  statusSince: string;
  task: string;
  /** Jumlah tugas sintetis; bukan antrean tugas nyata. */
  taskCount: { aktif: number; antre: number; selesai: number };
  history: Array<{ at: string; status: AiStatus; note: string }>;
};

export type OfficeSnapshot = {
  /** MOCK = data sintetis; belum ada event backend nyata (Tahap 07). */
  source: 'MOCK';
  simulation: true;
  notice: string;
  version: number;
  generatedAt: string;
  statuses: readonly AiStatus[];
  floors: typeof FLOORS;
  staff: Array<AiPersonnel & SnapshotStaff>;
};

const STEP_MS = 7000;
const TASKS: Record<AiStatus, string> = {
  Standby: 'Tidak ada tugas aktif',
  'Menerima tugas': 'Menerima tugas contoh',
  'Menunggu antrean': 'Menunggu giliran pada antrean contoh',
  Berkoordinasi: 'Koordinasi tugas contoh',
  'Sedang bekerja': 'Menyusun dokumen contoh',
  'Melakukan analisis': 'Menganalisis data sintetis',
  'Melakukan rapat': 'Rapat koordinasi contoh',
  'Melakukan pemeriksaan': 'Memeriksa draf contoh',
  'Melakukan revisi': 'Merevisi draf contoh',
  'Menunggu persetujuan': 'Menunggu keputusan Direktur (contoh)',
  Selesai: 'Hasil contoh tersimpan',
  Terkendala: 'Kendala contoh pada sumber data',
  'Anggaran terbatas': 'Ditahan gateway (simulasi anggaran)',
  Nonaktif: 'Dinonaktifkan (simulasi)',
};

// Skrip siklus sintetis agar seluruh 14 status dapat dilihat. Bukan aktivitas nyata.
const SCRIPT: readonly AiStatus[] = [
  'Standby', 'Menerima tugas', 'Menunggu antrean', 'Sedang bekerja', 'Melakukan analisis',
  'Melakukan pemeriksaan', 'Melakukan revisi', 'Menunggu persetujuan', 'Selesai',
  'Berkoordinasi', 'Melakukan rapat', 'Terkendala', 'Anggaran terbatas', 'Sedang bekerja',
];

/** Status simulasi deterministik per waktu. Nonaktif hanya TAI-11 pada slot tertentu. */
export function simulatedStatus(index: number, nowMs: number): { status: AiStatus; since: number } {
  const tick = Math.floor(nowMs / STEP_MS);
  const slot = (tick + index * 3) % SCRIPT.length;
  const status = SCRIPT[slot] as AiStatus;
  return { status, since: tick * STEP_MS };
}

/** Hitungan tugas sintetis deterministik. */
export function simulatedTaskCount(index: number, status: AiStatus, nowMs: number) {
  const tick = Math.floor(nowMs / STEP_MS);
  const idle = status === 'Standby' || status === 'Nonaktif';
  return { aktif: idle ? 0 : 1 + ((index + tick) % 3), antre: idle ? 0 : (index * 2 + tick) % 4, selesai: 3 + ((index * 5 + Math.floor(tick / 6)) % 9) };
}

/** Lima aktivitas terakhir sintetis (terbaru lebih dulu). */
export function simulatedHistory(index: number, nowMs: number) {
  return Array.from({ length: 5 }, (_, back) => {
    const at = nowMs - back * STEP_MS;
    const sim = simulatedStatus(index, at);
    return { at: new Date(sim.since).toISOString(), status: sim.status, note: '[SIMULASI] ' + TASKS[sim.status] };
  });
}

export function buildSimulatedSnapshot(nowMs: number = Date.now()): OfficeSnapshot {
  const staff = AI_PERSONNEL.map((person, index) => {
    const forcedInactive = person.code === 'TAI-11' && Math.floor(nowMs / STEP_MS) % 9 === 0;
    const sim = forcedInactive ? { status: 'Nonaktif' as AiStatus, since: nowMs } : simulatedStatus(index, nowMs);
    return {
      ...person,
      status: sim.status,
      statusSince: new Date(sim.since).toISOString(),
      task: '[SIMULASI] ' + TASKS[sim.status],
      taskCount: simulatedTaskCount(index, sim.status, nowMs),
      history: simulatedHistory(index, nowMs),
    };
  });
  return {
    source: 'MOCK',
    simulation: true,
    notice: 'Data sintetis. Status belum berasal dari event backend nyata dan tidak mencerminkan pekerjaan AI.',
    version: Math.floor(nowMs / STEP_MS),
    generatedAt: new Date(nowMs).toISOString(),
    statuses: AI_STATUSES,
    floors: FLOORS,
    staff,
  };
}
