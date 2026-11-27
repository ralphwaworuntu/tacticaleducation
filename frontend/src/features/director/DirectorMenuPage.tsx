import { Link, Navigate, useParams } from 'react-router-dom';
import { Construction } from 'lucide-react';
import { useDirectorMenus, useOfficeSnapshot } from './api';
import { menuIcon } from './menuIcons';

/** Halaman menu yang belum dibangun. Sengaja jujur: tidak ada angka, tombol atau data palsu. */
export function DirectorMenuPage() {
  const { slug } = useParams();
  const catalog = useDirectorMenus();
  const snapshot = useOfficeSnapshot(60_000);
  if (catalog.isLoading) return <p role="status" className="text-sm text-slate-300">Memuat menu…</p>;
  const menu = catalog.data?.menus.find(item => item.slug === slug);
  if (!menu) return <Navigate to="/direktur" replace />;
  if (menu.slug === 'kantor-ai') return <Navigate to="/direktur/kantor-ai" replace />;
  const group = catalog.data?.groups.find(item => item.id === menu.group);
  const Icon = menuIcon(menu.slug);
  const owners = (snapshot.data?.staff ?? []).filter(person => person.menus.includes(menu.no));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <p className="text-xs uppercase tracking-[0.2em] text-[#e7c978]">{group?.label} · Menu {String(menu.no).padStart(2, '0')}</p>
      <h1 className="flex items-center gap-3 text-2xl font-bold text-white"><Icon className="h-7 w-7 text-[#e7c978]" aria-hidden="true" />{menu.title}</h1>

      <div className="rounded-2xl border border-dashed border-[#d9b45b]/50 bg-[#d9b45b]/5 p-5">
        <p className="flex items-center gap-2 font-semibold text-[#f1d98f]"><Construction className="h-5 w-5" aria-hidden="true" />Belum tersedia</p>
        <p className="mt-2 text-sm text-slate-300">Menu ini belum dibangun. Fungsinya akan hadir pada Tahap {menu.stage} roadmap (Blueprint bagian {menu.blueprint}). Tidak ada data atau tindakan yang ditampilkan sampai fitur sungguhan tersedia.</p>
      </div>

      {owners.length > 0 && (
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <h2 className="text-sm font-semibold text-white">Personel AI terkait</h2>
          <ul className="mt-2 space-y-1 text-sm text-slate-300">
            {owners.map(person => <li key={person.code}><span className="mr-2 text-xs text-slate-500">{person.code}</span>{person.name}</li>)}
          </ul>
        </section>
      )}

      <Link to="/direktur" className="inline-block text-sm text-[#e7c978] underline underline-offset-4">Kembali ke beranda</Link>
    </div>
  );
}
