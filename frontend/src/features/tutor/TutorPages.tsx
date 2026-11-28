import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { CalendarDays, ClipboardCheck, FlaskConical, GraduationCap, Radio, BookOpen, FileText } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import {
  useTutorLocal, useTutorPortal, type AttendanceStatus, type TutorDoc, type TutorReport, type TutorSession,
} from './api';

const card = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm';
const input = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100';
const btn = 'inline-flex items-center justify-center rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50';

const STATUS_STYLE: Record<string, string> = {
  TERJADWAL: 'bg-slate-100 text-slate-700', BERLANGSUNG: 'bg-emerald-100 text-emerald-800', SELESAI: 'bg-blue-100 text-blue-800',
  DRAFT: 'bg-slate-100 text-slate-700', DIAJUKAN: 'bg-amber-100 text-amber-800', DISETUJUI: 'bg-emerald-100 text-emerald-800', REVISI: 'bg-rose-100 text-rose-800',
};

function Page({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const portal = useTutorPortal();
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-slate-600">{subtitle}</p>}
      </div>
      <p role="note" className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span><b>SIMULASI.</b> {portal.data?.notice ?? 'Data contoh fiktif, belum tersimpan ke database.'}</span>
      </p>
      {portal.isLoading ? <p role="status" className="text-sm text-slate-500">Memuat data…</p>
        : portal.isError ? <p role="alert" className="text-sm text-rose-600">Data Portal Tutor tidak dapat dimuat.</p>
        : children}
    </div>
  );
}

function Badge({ value }: { value: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[value] ?? 'bg-slate-100 text-slate-700'}`}>{value}</span>;
}

export function TutorHomePage() {
  const { user } = useAuth();
  const portal = useTutorPortal().data;
  const local = useTutorLocal();
  const today = portal?.sessions.find(item => item.status === 'BERLANGSUNG') ?? portal?.sessions.find(item => item.status === 'TERJADWAL');
  const reports = [...local.reports, ...(portal?.reports ?? [])];
  const tools = [
    { to: '/tutor/jadwal', label: 'Jadwal Pembelajaran', icon: CalendarDays, note: 'Sesi mengajar dan ruangan' },
    { to: '/tutor/absensi', label: 'Absensi Siswa', icon: ClipboardCheck, note: 'Catat kehadiran per sesi' },
    { to: '/admin/materials', label: 'Materi Pembelajaran', icon: BookOpen, note: 'Memakai modul Materi Belajar existing' },
    { to: '/admin/tryouts', label: 'Bank Soal', icon: FileText, note: 'Memakai modul Tryouts & Tes existing' },
    { to: '/admin/live-quiz', label: 'Live Quiz', icon: Radio, note: 'Memakai modul Live Quiz existing' },
    { to: '/tutor/evaluasi', label: 'Evaluasi Siswa', icon: GraduationCap, note: 'Ringkasan nilai dan catatan' },
  ];
  return (
    <Page title={`Selamat datang, ${user?.name ?? 'Tutor'}`} subtitle="Portal Tutor Tactical Edukasi. Anda hanya melihat fungsi sesuai kewenangan Tutor.">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className={card}><p className="text-xs text-slate-500">Sesi berikutnya</p><p className="mt-1 font-semibold text-slate-900">{today?.title ?? '-'}</p><p className="text-xs text-slate-500">{today ? `${today.date} · ${today.start}–${today.end} · ${today.room}` : ''}</p></div>
        <div className={card}><p className="text-xs text-slate-500">Siswa binaan (contoh)</p><p className="mt-1 text-2xl font-bold text-slate-900">{portal?.students.length ?? 0}</p></div>
        <div className={card}><p className="text-xs text-slate-500">Laporan diajukan</p><p className="mt-1 text-2xl font-bold text-slate-900">{reports.filter(item => item.status === 'DIAJUKAN').length}</p></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map(({ to, label, icon: Icon, note }) => (
          <Link key={to} to={to} className={`${card} flex items-start gap-3 transition hover:border-brand-300 hover:shadow-md`}>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon className="h-5 w-5" aria-hidden="true" /></span>
            <span><span className="block font-semibold text-slate-900">{label}</span><span className="text-xs text-slate-500">{note}</span></span>
          </Link>
        ))}
      </div>
      <p className="text-xs text-slate-500">Tutor tidak memiliki akses ke keuangan, pengaturan sistem, data seluruh pengguna, maupun Tactical AI Office Direktur.</p>
    </Page>
  );
}

export function TutorSchedulePage() {
  const sessions = useTutorPortal().data?.sessions ?? [];
  return (
    <Page title="Jadwal Pembelajaran" subtitle="Sesi mengajar Anda.">
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Tanggal</th><th className="p-3">Waktu</th><th className="p-3">Kegiatan</th><th className="p-3">Kelas</th><th className="p-3">Ruang</th><th className="p-3">Status</th></tr></thead>
          <tbody>{sessions.map(item => (
            <tr key={item.id} className="border-t border-slate-100"><td className="p-3">{item.date}</td><td className="p-3">{item.start}–{item.end}</td><td className="p-3 font-medium text-slate-900">{item.title}</td><td className="p-3">{item.className}</td><td className="p-3">{item.room}</td><td className="p-3"><Badge value={item.status} /></td></tr>
          ))}</tbody>
        </table>
      </div>
    </Page>
  );
}

const MARKS: AttendanceStatus[] = ['HADIR', 'IZIN', 'SAKIT', 'ALPA'];

export function TutorAttendancePage() {
  const portal = useTutorPortal().data;
  const local = useTutorLocal();
  const open = useMemo(() => (portal?.sessions ?? []).filter((item: TutorSession) => item.status !== 'TERJADWAL'), [portal]);
  const [sessionId, setSessionId] = useState('');
  const current = sessionId || open.find(item => item.status === 'BERLANGSUNG')?.id || open[0]?.id || '';
  const session = open.find(item => item.id === current);
  const students = (portal?.students ?? []).filter(item => item.className === session?.className);
  const marks = local.attendance[current] ?? portal?.attendance[current] ?? {};
  const set = (studentId: string, value: AttendanceStatus) => local.setAttendance(current, { ...marks, [studentId]: value });
  const count = (value: AttendanceStatus) => students.filter(item => (marks[item.id] ?? 'HADIR') === value).length;
  return (
    <Page title="Absensi Siswa" subtitle="Catat kehadiran siswa pada sesi yang sedang atau telah berlangsung.">
      <div className={`${card} space-y-4`}>
        <label className="block text-sm font-medium text-slate-700">Sesi
          <select className={`${input} mt-1`} value={current} onChange={event => setSessionId(event.target.value)}>
            {open.map(item => <option key={item.id} value={item.id}>{item.date} · {item.title} · {item.className}</option>)}
          </select>
        </label>
        <ul className="divide-y divide-slate-100">
          {students.map(student => (
            <li key={student.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="text-sm font-medium text-slate-900">{student.name}</span>
              <span role="radiogroup" aria-label={`Kehadiran ${student.name}`} className="flex gap-1">
                {MARKS.map(value => {
                  const active = (marks[student.id] ?? 'HADIR') === value;
                  return <button key={value} type="button" role="radio" aria-checked={active} onClick={() => set(student.id, value)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{value}</button>;
                })}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-600">{MARKS.map(value => `${value} ${count(value)}`).join(' · ')}</p>
          <button type="button" className={btn} onClick={() => { local.log(`Menyimpan absensi sesi ${current}`, 'Absensi Siswa'); toast.success('Absensi dicatat pada sesi ini (simulasi).'); }}>Simpan absensi</button>
        </div>
      </div>
    </Page>
  );
}

export function TutorEvaluationPage() {
  const list = useTutorPortal().data?.evaluations ?? [];
  const average = (key: 'tryout' | 'practice' | 'cermat' | 'attendance') => list.length ? Math.round(list.reduce((sum, item) => sum + item[key], 0) / list.length) : 0;
  return (
    <Page title="Evaluasi Siswa" subtitle="Ringkasan hasil belajar siswa binaan.">
      <div className="grid gap-3 sm:grid-cols-4">
        {([['Rerata Tryout', 'tryout'], ['Rerata Latihan', 'practice'], ['Rerata Kecermatan', 'cermat'], ['Kehadiran %', 'attendance']] as const)
          .map(([label, key]) => <div key={key} className={card}><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold text-slate-900">{average(key)}</p></div>)}
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Siswa</th><th className="p-3">Tryout</th><th className="p-3">Latihan</th><th className="p-3">Kecermatan</th><th className="p-3">Hadir %</th><th className="p-3">Catatan</th></tr></thead>
          <tbody>{list.map(item => (
            <tr key={item.studentId} className="border-t border-slate-100"><td className="p-3 font-medium text-slate-900">{item.name}</td><td className="p-3">{item.tryout}</td><td className="p-3">{item.practice}</td><td className="p-3">{item.cermat}</td><td className="p-3">{item.attendance}</td><td className="p-3 text-slate-600">{item.note}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </Page>
  );
}

export function TutorDocumentationPage() {
  const portal = useTutorPortal().data;
  const local = useTutorLocal();
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<TutorDoc['kind']>('FOTO');
  const docs = [...local.documents, ...(portal?.documents ?? [])];
  const submit = () => {
    if (!title.trim()) { toast.error('Judul dokumentasi wajib diisi.'); return; }
    const sessionId = portal?.sessions.find(item => item.status === 'BERLANGSUNG')?.id ?? portal?.sessions[0]?.id ?? '';
    local.addDocument({ id: `D-L${local.documents.length + 1}`, date: new Date().toISOString().slice(0, 10), title: title.trim(), kind, sessionId });
    local.log(`Mencatat dokumentasi "${title.trim()}"`, 'Dokumentasi Kegiatan');
    setTitle(''); toast.success('Dokumentasi dicatat (simulasi, berkas tidak diunggah).');
  };
  return (
    <Page title="Dokumentasi Kegiatan" subtitle="Catat foto, video, atau dokumen pendukung kegiatan.">
      <div className={`${card} grid gap-3 sm:grid-cols-[1fr_9rem_auto] sm:items-end`}>
        <label className="text-sm font-medium text-slate-700">Judul<input className={`${input} mt-1`} value={title} onChange={event => setTitle(event.target.value)} placeholder="Mis. Dokumentasi sesi Live Quiz" /></label>
        <label className="text-sm font-medium text-slate-700">Jenis<select className={`${input} mt-1`} value={kind} onChange={event => setKind(event.target.value as TutorDoc['kind'])}><option>FOTO</option><option>VIDEO</option><option>DOKUMEN</option></select></label>
        <button type="button" className={btn} onClick={submit}>Catat</button>
      </div>
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm">
        {docs.map(item => <li key={item.id} className="flex items-center justify-between gap-3 p-3 text-sm"><span><span className="font-medium text-slate-900">{item.title}</span><span className="ml-2 text-xs text-slate-500">{item.date} · sesi {item.sessionId}</span></span><Badge value={item.kind} /></li>)}
      </ul>
    </Page>
  );
}

export function TutorReportPage() {
  const portal = useTutorPortal().data;
  const local = useTutorLocal();
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const reports: TutorReport[] = [...local.reports, ...(portal?.reports ?? [])];
  const submit = () => {
    if (!title.trim() || !summary.trim()) { toast.error('Judul dan ringkasan laporan wajib diisi.'); return; }
    local.addReport({ id: `L-L${local.reports.length + 1}`, date: new Date().toISOString().slice(0, 10), title: title.trim(), summary: summary.trim(), status: 'DIAJUKAN' });
    local.log(`Mengajukan laporan "${title.trim()}"`, 'Pengajuan Laporan');
    setTitle(''); setSummary(''); toast.success('Laporan diajukan untuk ditinjau (simulasi).');
  };
  return (
    <Page title="Pengajuan Laporan" subtitle="Ajukan laporan kegiatan untuk ditinjau.">
      <div className={`${card} space-y-3`}>
        <label className="block text-sm font-medium text-slate-700">Judul laporan<input className={`${input} mt-1`} value={title} onChange={event => setTitle(event.target.value)} /></label>
        <label className="block text-sm font-medium text-slate-700">Ringkasan kegiatan<textarea className={`${input} mt-1 min-h-24`} value={summary} onChange={event => setSummary(event.target.value)} /></label>
        <button type="button" className={btn} onClick={submit}>Ajukan laporan</button>
      </div>
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm">
        {reports.map(item => <li key={item.id} className="space-y-1 p-3 text-sm"><div className="flex items-center justify-between gap-3"><span className="font-medium text-slate-900">{item.title}</span><Badge value={item.status} /></div><p className="text-slate-600">{item.summary}</p><p className="text-xs text-slate-400">{item.date}</p></li>)}
      </ul>
    </Page>
  );
}

export function TutorHistoryPage() {
  const portal = useTutorPortal().data;
  const local = useTutorLocal();
  const rows = [...local.history, ...(portal?.history ?? [])];
  return (
    <Page title="Riwayat Kegiatan" subtitle="Catatan tindakan Anda pada Portal Tutor.">
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm">
        {rows.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"><span className="text-slate-900">{item.action}</span><span className="text-xs text-slate-500">{item.menu} · {item.at}</span></li>)}
      </ul>
    </Page>
  );
}
