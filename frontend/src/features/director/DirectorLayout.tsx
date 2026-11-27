import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, LayoutGrid, ListChecks, LogOut, Menu as MenuIcon, X, BadgeCheck, Bot } from 'lucide-react';
import { apiGet } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useDirectorMenus, type DirectorMenu } from './api';
import { menuIcon } from './menuIcons';

const quick = [
  { label: 'Beranda', to: '/direktur', icon: Home, end: true },
  { label: 'AI Manager', to: '/direktur/ai-manager', icon: Bot, end: false },
  { label: 'Tugas', to: '/direktur/task', icon: ListChecks, end: false },
  { label: 'Persetujuan', to: '/direktur/persetujuan', icon: BadgeCheck, end: false },
];

export function DirectorLayout() {
  const { user, accessToken } = useAuth();
  // Otorisasi final ada di backend; pemeriksaan ini mencegah klaim peran dari penyimpanan browser.
  const session = useQuery({
    queryKey: ['director-session', user?.id, accessToken],
    queryFn: () => apiGet<{ profile: { id: string; role: string } }>('/auth/me'),
    retry: false, gcTime: 0, refetchOnMount: 'always',
  });
  if (session.isFetching) {
    return <div role="status" className="flex min-h-[100dvh] items-center justify-center bg-[#050d1f] text-sm text-slate-300">Memeriksa akses Direktur…</div>;
  }
  if (session.isError || session.data?.profile.role !== 'DIRECTOR' || session.data.profile.id !== user?.id) {
    return <Navigate to="/auth/login" replace />;
  }
  return <Shell />;
}

function Shell() {
  const [drawer, setDrawer] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const catalog = useDirectorMenus();
  const fullBleed = location.pathname === '/direktur/kantor-ai';

  const signOut = () => { logout(); navigate('/auth/login', { replace: true }); };

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#050d1f] text-slate-100">
      <aside className="hidden w-72 shrink-0 flex-col border-r border-[#d9b45b]/20 bg-[#07122a] lg:flex" aria-label="Menu Direktur">
        <Brand />
        <MenuList catalog={catalog.data} onNavigate={() => undefined} />
        <Footer name={user?.name} onSignOut={signOut} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-[#d9b45b]/20 bg-[#07122a] px-4 py-3 lg:hidden">
          <Brand compact />
          <button type="button" aria-label="Buka semua menu" onClick={() => setDrawer(true)}
            className="rounded-lg border border-[#d9b45b]/40 p-2 text-[#e7c978] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
            <MenuIcon className="h-5 w-5" />
          </button>
        </header>

        <main className={fullBleed ? 'relative min-h-0 flex-1' : 'min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8'}>
          <Outlet />
        </main>

        <nav aria-label="Akses cepat" className="grid grid-cols-5 border-t border-[#d9b45b]/20 bg-[#07122a] pb-[env(safe-area-inset-bottom)] lg:hidden">
          {quick.map(({ label, to, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? 'text-[#e7c978]' : 'text-slate-300'}`}>
              <Icon className="h-5 w-5" aria-hidden="true" />{label}
            </NavLink>
          ))}
          <button type="button" onClick={() => setDrawer(true)} className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-slate-300">
            <LayoutGrid className="h-5 w-5" aria-hidden="true" />Semua Menu
          </button>
        </nav>
      </div>

      {drawer && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Semua menu">
          <div className="flex w-[84%] max-w-sm flex-col bg-[#07122a]">
            <div className="flex items-center justify-between border-b border-[#d9b45b]/20 pr-3">
              <Brand compact />
              <button type="button" aria-label="Tutup menu" onClick={() => setDrawer(false)} className="rounded-lg p-2 text-slate-200"><X className="h-5 w-5" /></button>
            </div>
            <MenuList catalog={catalog.data} onNavigate={() => setDrawer(false)} />
            <Footer name={user?.name} onSignOut={signOut} />
          </div>
          <button type="button" aria-label="Tutup" className="flex-1 bg-black/60" onClick={() => setDrawer(false)} />
        </div>
      )}
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/direktur" className={`block px-5 ${compact ? 'py-1' : 'py-5'}`}>
      <span className="block text-sm font-bold tracking-[0.22em] text-[#e7c978]">TACTICAL AI OFFICE</span>
      {!compact && <span className="mt-1 block text-[10px] tracking-[0.18em] text-slate-300">INTELLIGENT • INTEGRATED • EFFICIENT</span>}
    </Link>
  );
}

function MenuList({ catalog, onNavigate }: { catalog?: { groups: { id: string; label: string }[]; menus: DirectorMenu[] }; onNavigate: () => void }) {
  if (!catalog) return <div className="flex-1 px-5 py-4 text-sm text-slate-400">Memuat menu…</div>;
  return (
    <nav aria-label="29 menu pengelolaan" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
      {catalog.groups.map(group => (
        <div key={group.id} className="mt-3">
          <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">{group.label}</p>
          {catalog.menus.filter(menu => menu.group === group.id).map(menu => {
            const Icon = menuIcon(menu.slug);
            const planned = menu.availability === 'PLANNED';
            return (
              <NavLink key={menu.slug} to={`/direktur/${menu.slug}`} onClick={onNavigate}
                className={({ isActive }) => `group flex items-center gap-3 rounded-lg px-2 py-2 text-sm transition-colors ${isActive ? 'bg-[#d9b45b]/15 text-[#f1d98f]' : planned ? 'text-slate-400 hover:bg-white/5' : 'text-slate-100 hover:bg-white/5'}`}>
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate"><span className="mr-1.5 text-[10px] text-slate-500">{String(menu.no).padStart(2, '0')}</span>{menu.title}</span>
                {planned && <span className="rounded border border-slate-600 px-1 text-[9px] uppercase text-slate-400">Segera</span>}
              </NavLink>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function Footer({ name, onSignOut }: { name?: string; onSignOut: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 border-t border-[#d9b45b]/20 px-5 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-white">{name ?? 'Direktur'}</p>
        <p className="text-[11px] text-[#e7c978]">Direktur</p>
      </div>
      <button type="button" onClick={onSignOut} aria-label="Keluar" className="rounded-lg border border-slate-600 p-2 text-slate-200 hover:border-[#d9b45b]"><LogOut className="h-4 w-4" /></button>
    </div>
  );
}
