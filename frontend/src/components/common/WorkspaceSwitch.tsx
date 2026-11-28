import { Link } from 'react-router-dom';
import { Building2, Globe2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

type Workspace = 'office' | 'website';

/**
 * Pengalih ruang kerja khusus Direktur: TACTICAL AI OFFICE <-> WEBSITE MANAGEMENT.
 * Sesi login yang sama dipakai; tidak ada logout. Peran lain tidak melihat tombol ini,
 * dan rute tujuan tetap dijaga ProtectedRoute serta otorisasi backend.
 */
export function WorkspaceSwitch({ current, tone = 'light' }: { current: Workspace; tone?: 'light' | 'dark' }) {
  const { user } = useAuth();
  if (user?.role !== 'DIRECTOR') return null;
  const dark = tone === 'dark';
  const item = (active: boolean) => dark
    ? active ? 'bg-[#d9b45b] text-[#06101f] shadow' : 'text-slate-200 hover:bg-white/10'
    : active ? 'bg-[#0b1f45] text-[#f1d98f] shadow' : 'text-slate-600 hover:bg-slate-100';
  return (
    <nav aria-label="Ruang kerja Direktur"
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-xl border p-0.5 text-[11px] font-bold tracking-wide ${dark ? 'border-[#d9b45b]/40 bg-[#0a1832]' : 'border-slate-200 bg-white'}`}>
      <Link to="/direktur" aria-current={current === 'office' ? 'page' : undefined}
        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors ${item(current === 'office')}`}>
        <Building2 className="h-3.5 w-3.5" aria-hidden="true" /><span className="hidden sm:inline">TACTICAL AI OFFICE</span><span className="sm:hidden">AI OFFICE</span>
      </Link>
      <Link to="/admin" aria-current={current === 'website' ? 'page' : undefined}
        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors ${item(current === 'website')}`}>
        <Globe2 className="h-3.5 w-3.5" aria-hidden="true" /><span className="hidden sm:inline">WEBSITE MANAGEMENT</span><span className="sm:hidden">WEBSITE</span>
      </Link>
    </nav>
  );
}
