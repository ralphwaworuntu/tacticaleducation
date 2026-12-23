import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, CalendarCheck, CircleAlert, CreditCard, Radio, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/common/PageHeader';
import { apiGet } from '@/lib/api';

type PortalSummary = {
  updatedAt: string;
  saved: number;
  expected: number;
  members: number;
  exams: number;
  live: number;
  packages: number;
  sales: number;
  blocks: number;
};

export function PortalSummaryPage() {
  const query = useQuery({
    queryKey: ['admin-portal-summary'],
    queryFn: () => apiGet<{ portal: PortalSummary }>('/admin/overview'),
    refetchInterval: 60000,
  });
  const data = query.data?.portal;
  const [openedAt] = useState(() => new Date());
  const date = data?.updatedAt ? new Date(data.updatedAt) : openedAt;
  const zone = 'Asia/Makassar';
  const cards = [
    { label: 'Absensi', value: data && `${data.saved} dari ${data.expected}`, hint: 'sesi tersimpan hari ini', to: 'absensi/harian', Icon: CalendarCheck, tone: 'bg-emerald-50 text-emerald-600' },
    { label: 'Umum', value: data?.members, hint: 'akun siswa terdaftar', to: 'overview', Icon: Users, tone: 'bg-sky-50 text-sky-600' },
    { label: 'Kontrol Ujian', value: data?.exams, hint: 'sesi ujian belum selesai', to: 'exam-control', Icon: ShieldCheck, tone: 'bg-violet-50 text-violet-600' },
    { label: 'Live Quiz', value: data?.live, hint: 'kuis aktif', to: 'live-quiz', Icon: Radio, tone: 'bg-rose-50 text-rose-600' },
    { label: 'Konten Akademik', value: data?.packages, hint: 'paket tryout dan latihan', to: 'tryouts', Icon: BookOpen, tone: 'bg-amber-50 text-amber-600' },
    { label: 'Bisnis', value: data?.sales, hint: 'transaksi hari ini', to: 'commerce', Icon: CreditCard, tone: 'bg-teal-50 text-teal-600' },
  ];
  const notices = data ? [
    { count: data.expected - data.saved, label: 'sesi absensi belum disimpan', action: 'Lihat absensi', to: 'absensi/harian' },
    { count: data.blocks, label: 'blokir ujian aktif', action: 'Lihat blokir', to: 'blokir' },
  ].filter(item => item.count > 0) : [];
  return (
    <section className="flex min-h-[calc(100dvh-6.5rem)] flex-col gap-5 sm:gap-6">
      <PageHeader title="Dashboard Admin" description={date.toLocaleDateString('id-ID', { dateStyle: 'full', timeZone: zone }) + ' · WITA'} />
      {query.isError && <p role="alert">Ringkasan gagal dimuat. <button className="underline" onClick={() => void query.refetch()}>Coba lagi</button></p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-busy={query.isLoading}>
        {cards.map(({ label, value, hint, to, Icon, tone }) => (
          <Link key={to} to={'/admin/' + to} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-slate-300 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">{label}</h2>
              <span className={'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ' + tone}>
                <Icon size={20} />
              </span>
            </div>
            <p className="my-2 text-3xl font-bold tabular-nums">{value ?? '—'}</p>
            <p className="text-sm text-slate-600">{hint}</p>
          </Link>
        ))}
      </div>
      <section className="mt-auto overflow-hidden rounded-xl border border-slate-200 bg-white">
        <header className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-5 py-3">
          <h2 className="font-bold">Perlu perhatian</h2>
          {data && <small>Diperbarui {date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: zone })} WITA</small>}
        </header>
        {notices.map(item => <Link key={item.to} to={'/admin/' + item.to} className="group flex flex-wrap items-center gap-2 border-t border-slate-100 px-5 py-4 transition-colors hover:bg-slate-50">
          <CircleAlert size={18} /><span>{item.count} {item.label}</span>
          <span className="ml-auto flex items-center gap-1 text-sm font-semibold text-slate-600 transition-colors group-hover:text-slate-900">{item.action}<ArrowRight size={16} /></span>
        </Link>)}
        {!notices.length && <p className="p-5 text-sm">{data ? 'Semua sesi tercatat dan tidak ada blokir ujian aktif.' : query.isLoading ? 'Memuat ringkasan…' : 'Ringkasan belum tersedia.'}</p>}
      </section>
    </section>
  );
}
