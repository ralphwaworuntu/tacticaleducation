// Data contoh Portal Tutor (SIMULASI). Modul murni: tanpa impor, tanpa database, tanpa dotenv.
// Tabel jadwal, absensi, evaluasi, dokumentasi dan laporan belum ada pada skema existing; pembuatannya
// memerlukan paket migrasi tersendiri. Sampai itu terpasang, seluruh isi di bawah ini fiktif dan tidak
// berasal dari data siswa, tutor atau transaksi nyata.

export const TUTOR_NOTICE =
  'SIMULASI: data contoh fiktif untuk mencoba alur Portal Tutor. Belum tersimpan ke database dan bukan data siswa nyata.';

export type TutorSession = {
  id: string; date: string; start: string; end: string; title: string; className: string; room: string;
  status: 'TERJADWAL' | 'BERLANGSUNG' | 'SELESAI';
};
export type TutorStudent = { id: string; name: string; className: string };
export type AttendanceStatus = 'HADIR' | 'IZIN' | 'SAKIT' | 'ALPA';
export type TutorEvaluation = {
  studentId: string; name: string; tryout: number; practice: number; cermat: number; attendance: number; note: string;
};
export type TutorDoc = { id: string; date: string; title: string; kind: 'FOTO' | 'VIDEO' | 'DOKUMEN'; sessionId: string };
export type TutorReport = {
  id: string; date: string; title: string; summary: string; status: 'DRAFT' | 'DIAJUKAN' | 'DISETUJUI' | 'REVISI';
};
export type TutorHistory = { id: string; at: string; action: string; menu: string };

export type TutorPortal = {
  notice: string;
  simulated: true;
  tutor: { name: string; subjects: readonly string[] };
  sessions: TutorSession[];
  students: TutorStudent[];
  attendance: Record<string, Record<string, AttendanceStatus>>;
  evaluations: TutorEvaluation[];
  documents: TutorDoc[];
  reports: TutorReport[];
  history: TutorHistory[];
};

const STUDENTS: readonly TutorStudent[] = [
  { id: 'S-01', name: 'Siswa Contoh Alfa', className: 'Kelas Contoh A' },
  { id: 'S-02', name: 'Siswa Contoh Bravo', className: 'Kelas Contoh A' },
  { id: 'S-03', name: 'Siswa Contoh Charlie', className: 'Kelas Contoh A' },
  { id: 'S-04', name: 'Siswa Contoh Delta', className: 'Kelas Contoh A' },
  { id: 'S-05', name: 'Siswa Contoh Echo', className: 'Kelas Contoh B' },
  { id: 'S-06', name: 'Siswa Contoh Foxtrot', className: 'Kelas Contoh B' },
  { id: 'S-07', name: 'Siswa Contoh Golf', className: 'Kelas Contoh B' },
  { id: 'S-08', name: 'Siswa Contoh Hotel', className: 'Kelas Contoh B' },
];

const iso = (base: Date, offsetDays: number) => {
  const copy = new Date(base.getTime() + offsetDays * 86_400_000);
  return `${copy.getUTCFullYear()}-${String(copy.getUTCMonth() + 1).padStart(2, '0')}-${String(copy.getUTCDate()).padStart(2, '0')}`;
};

export function buildTutorPortal(now: Date = new Date()): TutorPortal {
  const sessions: TutorSession[] = [
    { id: 'J-01', date: iso(now, -2), start: '15:30', end: '17:00', title: 'Pembahasan Tryout Kecermatan', className: 'Kelas Contoh A', room: 'Ruang Contoh 1', status: 'SELESAI' },
    { id: 'J-02', date: iso(now, -1), start: '15:30', end: '17:00', title: 'Latihan Soal Numerik', className: 'Kelas Contoh B', room: 'Ruang Contoh 2', status: 'SELESAI' },
    { id: 'J-03', date: iso(now, 0), start: '15:30', end: '17:00', title: 'Live Quiz Penguatan Materi', className: 'Kelas Contoh A', room: 'Ruang Contoh 1', status: 'BERLANGSUNG' },
    { id: 'J-04', date: iso(now, 1), start: '15:30', end: '17:00', title: 'Latihan Soal Verbal', className: 'Kelas Contoh B', room: 'Ruang Contoh 2', status: 'TERJADWAL' },
    { id: 'J-05', date: iso(now, 3), start: '09:00', end: '11:00', title: 'Simulasi Tryout Mingguan', className: 'Kelas Contoh A', room: 'Ruang Contoh 1', status: 'TERJADWAL' },
  ];
  const attendance: Record<string, Record<string, AttendanceStatus>> = {};
  sessions.filter(item => item.status !== 'TERJADWAL').forEach((session, index) => {
    attendance[session.id] = Object.fromEntries(
      STUDENTS.filter(student => student.className === session.className)
        .map((student, i) => [student.id, (i + index) % 7 === 5 ? 'IZIN' : 'HADIR' as AttendanceStatus]),
    );
  });
  return {
    notice: TUTOR_NOTICE,
    simulated: true,
    tutor: { name: 'Tutor Demo', subjects: ['Kecermatan', 'Numerik', 'Verbal'] },
    sessions,
    students: [...STUDENTS],
    attendance,
    evaluations: STUDENTS.map((student, i) => ({
      studentId: student.id, name: student.name,
      tryout: 62 + ((i * 7) % 31), practice: 58 + ((i * 11) % 35), cermat: 60 + ((i * 5) % 33), attendance: 80 + ((i * 3) % 21),
      note: i % 3 === 0 ? 'Perlu penguatan latihan numerik.' : i % 3 === 1 ? 'Stabil, pertahankan ritme latihan.' : 'Meningkat pada tes kecermatan.',
    })),
    documents: [
      { id: 'D-01', date: iso(now, -2), title: 'Dokumentasi pembahasan tryout', kind: 'FOTO', sessionId: 'J-01' },
      { id: 'D-02', date: iso(now, -1), title: 'Rekaman ringkas latihan numerik', kind: 'VIDEO', sessionId: 'J-02' },
      { id: 'D-03', date: iso(now, -1), title: 'Lembar kerja latihan (contoh)', kind: 'DOKUMEN', sessionId: 'J-02' },
    ],
    reports: [
      { id: 'L-01', date: iso(now, -2), title: 'Laporan kegiatan pembahasan tryout', summary: 'Pembahasan 40 soal kecermatan; seluruh siswa hadir.', status: 'DISETUJUI' },
      { id: 'L-02', date: iso(now, -1), title: 'Laporan latihan numerik', summary: 'Latihan 30 soal numerik; satu siswa izin.', status: 'DIAJUKAN' },
    ],
    history: [
      { id: 'H-01', at: `${iso(now, -2)} 17:10`, action: 'Mengisi absensi sesi J-01', menu: 'Absensi Siswa' },
      { id: 'H-02', at: `${iso(now, -2)} 17:25`, action: 'Mengajukan laporan L-01', menu: 'Pengajuan Laporan' },
      { id: 'H-03', at: `${iso(now, -1)} 17:05`, action: 'Mengunggah dokumentasi D-02', menu: 'Dokumentasi Kegiatan' },
      { id: 'H-04', at: `${iso(now, -1)} 17:20`, action: 'Mengajukan laporan L-02', menu: 'Pengajuan Laporan' },
    ],
  };
}
