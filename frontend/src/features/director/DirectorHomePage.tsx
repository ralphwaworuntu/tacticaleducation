import { Link } from 'react-router-dom';
import { ArrowRight, Building2, FlaskConical, Globe2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useDirectorMenus, useOfficeSnapshot } from './api';
import { menuIcon } from './menuIcons';

export function DirectorHomePage() {
  const { user } = useAuth();
  const catalog = useDirectorMenus();
  const snapshot = useOfficeSnapshot(8000);
  const menus = catalog.data?.menus ?? [];
  const active = menus.filter(menu => menu.availability === 'ACTIVE').length;
  const staff = snapshot.data?.staff ?? [];
  const count = (...names: string[]) => staff.filter(person => names.includes(person.status)).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-[#d9b45b]/40 bg-gradient-to-r from-[#0b1f45] via-[#0a1832] to-[#06101f] p-5 sm:flex-row sm:items-center sm:p-6">
        <span className="grid h-24 w-24 shrink-0 place-items-center rounded-2xl bg-white p-2 shadow-[0_0_0_3px_rgba(212,175,55,0.75),0_0_28px_rgba(212,175,55,0.25)]">
          <img src="/Logo_tactical.png" alt="Logo resmi Tactical Edukasi" width={80} height={80} className="h-full w-full object-contain" />
        </span>
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.2em] text-[#e7c978]">Director Command Center</p>
          <p className="mt-1 bg-gradient-to-r from-[#f6e3a1] via-[#d4af37] to-[#f6e3a1] bg-clip-text text-xl font-extrabold tracking-[0.14em] text-transparent sm:text-2xl">TACTICAL AI OFFICE</p>
          <p className="text-[11px] tracking-[0.2em] text-slate-300">INTELLIGENT • INTEGRATED • EFFICIENT</p>
          <h1 className="mt-3 text-lg font-bold text-white sm:text-xl">Selamat datang, {user?.name ?? 'Direktur'}</h1>
          <p className="mt-0.5 text-sm text-slate-300">Pusat kendali TACTICAL AI OFFICE. Menu yang belum dibangun ditandai jelas dan tidak berpura-pura aktif.</p>
        </div>
      </header>

      <Link to="/direktur/kantor-ai"
        className="group relative block overflow-hidden rounded-2xl border border-[#d9b45b]/40 bg-gradient-to-br from-[#0b1f45] via-[#0a1832] to-[#06101f] p-6 sm:p-8">
        <Building2 className="absolute -right-4 -top-4 h-40 w-40 text-[#d9b45b]/10" aria-hidden="true" />
        <p className="text-xs uppercase tracking-[0.2em] text-[#e7c978]">Menu 01 · Aktif</p>
        <h2 className="mt-2 text-2xl font-bold text-white">Virtual AI Office 3D</h2>
        <p className="mt-2 max-w-xl text-sm text-slate-300">Gedung lima lantai dengan 13 personel AI. Jelajahi gedung, lantai, ruangan dan personel secara interaktif.</p>
        <span className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#d9b45b] px-4 py-2 text-sm font-semibold text-[#06101f] group-hover:bg-[#f1d98f]">
          Masuki kantor <ArrowRight className="h-4 w-4" />
        </span>
      </Link>

      <Link to="/admin"
        className="group block rounded-2xl border border-white/15 bg-white/[0.04] p-5 hover:border-[#d9b45b]/60">
        <p className="text-xs uppercase tracking-[0.2em] text-[#e7c978]">Ruang kerja 2</p>
        <h2 className="mt-1 flex items-center gap-2 text-xl font-bold text-white"><Globe2 className="h-5 w-5 text-[#e7c978]" aria-hidden="true" />WEBSITE MANAGEMENT</h2>
        <p className="mt-1 max-w-2xl text-sm text-slate-300">Seluruh menu Admin existing (konten, Live Quiz, tryout, materi, paket, member, dan pengguna) tanpa login ulang. Data dan fungsinya sama dengan website Tactical Edukasi.</p>
        <span className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#e7c978] group-hover:text-[#f1d98f]">Buka Website Management <ArrowRight className="h-4 w-4" /></span>
      </Link>

      <section aria-label="Ringkasan" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Menu aktif" value={`${active} / ${menus.length || 29}`} note="Sisanya sesuai roadmap" />
        <Stat label="Personel AI" value={String(staff.length || 13)} note="Direktur di luar hitungan" />
        <Stat label="Lantai" value="5" note="Executive hingga Administrasi" />
        <Stat label="Mode data" value="SIMULASI" note="MOCK, tanpa API berbayar" accent />
      </section>

      <section aria-label="Status personel (simulasi)" className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <FlaskConical className="h-4 w-4 text-[#e7c978]" aria-hidden="true" /> Status personel AI
          <span className="rounded border border-[#d9b45b]/60 px-1.5 text-[10px] uppercase text-[#e7c978]">Simulasi</span>
        </div>
        <p className="mt-1 text-xs text-slate-400">{snapshot.data?.notice ?? 'Memuat snapshot…'}</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Count label="Bekerja & analisis" value={count('Sedang bekerja', 'Melakukan analisis', 'Melakukan revisi', 'Melakukan pemeriksaan')} />
          <Count label="Koordinasi & rapat" value={count('Berkoordinasi', 'Melakukan rapat', 'Menerima tugas')} />
          <Count label="Menunggu" value={count('Menunggu antrean', 'Menunggu persetujuan')} />
          <Count label="Kendala / terbatas" value={count('Terkendala', 'Anggaran terbatas', 'Nonaktif')} />
        </dl>
      </section>

      <section aria-label="Kelompok menu" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(catalog.data?.groups ?? []).map(group => {
          const items = menus.filter(menu => menu.group === group.id);
          return (
            <div key={group.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <h3 className="text-sm font-semibold text-[#e7c978]">{group.label}</h3>
              <ul className="mt-2 space-y-1">
                {items.map(menu => {
                  const Icon = menuIcon(menu.slug);
                  return (
                    <li key={menu.slug}>
                      <Link to={`/direktur/${menu.slug}`} className="flex items-center gap-2 rounded px-1 py-1 text-sm text-slate-200 hover:bg-white/5">
                        <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        <span className="flex-1">{menu.title}</span>
                        <span className={`text-[10px] uppercase ${menu.availability === 'ACTIVE' ? 'text-emerald-300' : 'text-slate-500'}`}>
                          {menu.availability === 'ACTIVE' ? 'Aktif' : `Tahap ${menu.stage}`}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </section>
    </div>
  );
}

function Stat({ label, value, note, accent = false }: { label: string; value: string; note: string; accent?: boolean }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-xs text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${accent ? 'text-[#e7c978]' : 'text-white'}`}>{value}</p>
      <p className="mt-0.5 text-[11px] text-slate-500">{note}</p>
    </div>
  );
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-[#0a1832] p-3">
      <dt className="text-[11px] text-slate-400">{label}</dt>
      <dd className="mt-1 text-xl font-bold text-white">{value}</dd>
    </div>
  );
}
