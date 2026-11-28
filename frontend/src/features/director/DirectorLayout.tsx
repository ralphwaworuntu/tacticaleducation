import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, LayoutGrid, ListChecks, LogOut, Menu as MenuIcon, X, BadgeCheck, Bot, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { apiGet } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useDirectorMenus, type DirectorMenu } from './api';
import { menuIcon } from './menuIcons';
import { WorkspaceSwitch } from '@/components/common/WorkspaceSwitch';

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
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const toggle = () => setCollapsed(value => { const next = !value; writeCollapsed(next); return next; });

  const signOut = () => { logout(); navigate('/auth/login', { replace: true }); };

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#050d1f] text-slate-100">
      <aside className={`hidden shrink-0 flex-col border-r border-[#d9b45b]/20 bg-[#07122a] transition-[width] duration-200 lg:flex ${collapsed ? 'w-[76px]' : 'w-[19rem]'}`} aria-label="Menu Direktur">
        <Brand collapsed={collapsed} />
        <button type="button" onClick={toggle} aria-expanded={!collapsed} aria-label={collapsed ? 'Perluas menu samping' : 'Ciutkan menu samping'}
          className={`mx-3 mb-1 flex items-center gap-2 rounded-lg border border-white/10 px-2 py-1.5 text-[11px] text-slate-300 hover:border-[#d9b45b]/60 hover:text-white ${collapsed ? 'justify-center' : ''}`}>
          {collapsed ? <ChevronsRight className="h-4 w-4" aria-hidden="true" /> : <><ChevronsLeft className="h-4 w-4" aria-hidden="true" />Ciutkan menu</>}
        </button>
        <MenuList catalog={catalog.data} onNavigate={() => undefined} collapsed={collapsed} />
        <Footer name={user?.name} onSignOut={signOut} collapsed={collapsed} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="hidden items-center justify-between gap-3 border-b border-[#d9b45b]/20 bg-[#07122a] px-5 py-2 lg:flex">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Portal Direktur · Ruang kerja</p>
          <WorkspaceSwitch current="office" tone="dark" />
        </header>
        <header className="flex items-center justify-between gap-3 border-b border-[#d9b45b]/20 bg-[#07122a] px-4 py-3 lg:hidden">
          <Brand compact />
          <WorkspaceSwitch current="office" tone="dark" />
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

const COLLAPSE_KEY = 'tai.director.sidebar';
function readCollapsed(): boolean {
  try { return window.localStorage.getItem(COLLAPSE_KEY) === 'collapsed'; } catch { return false; }
}
function writeCollapsed(value: boolean) {
  try { window.localStorage.setItem(COLLAPSE_KEY, value ? 'collapsed' : 'expanded'); } catch { /* penyimpanan dinonaktifkan: preferensi tidak disimpan */ }
}

/** Logo resmi Tactical Edukasi pada lencana putih agar warna asli logo tetap terbaca di latar navy. */
function Brand({ compact = false, collapsed = false }: { compact?: boolean; collapsed?: boolean }) {
  return (
    <Link to="/direktur" aria-label="TACTICAL AI OFFICE, beranda Direktur"
      className={`flex items-center gap-3 ${collapsed ? 'justify-center px-2' : 'px-4'} ${compact ? 'py-1.5' : 'py-4'}`}>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white p-1 shadow-[0_0_0_2px_rgba(212,175,55,0.7)]">
        <img src="/Logo_tactical.png" alt="Logo Tactical Edukasi" width={36} height={36} className="h-full w-full object-contain" />
      </span>
      {!collapsed && (
        <span className="min-w-0">
          <span className="block text-sm font-bold tracking-[0.2em] text-[#e7c978]">TACTICAL AI OFFICE</span>
          {!compact && <span className="mt-1 block text-[9px] leading-snug tracking-[0.08em] text-slate-300">INTELLIGENT • INTEGRATED • EFFICIENT</span>}
        </span>
      )}
    </Link>
  );
}

function MenuList({ catalog, onNavigate, collapsed = false }: {
  catalog?: { groups: { id: string; label: string }[]; menus: DirectorMenu[] }; onNavigate: () => void; collapsed?: boolean;
}) {
  const [tip, setTip] = useState<{ label: string; top: number } | null>(null);
  if (!catalog) return <div className="flex-1 px-5 py-4 text-sm text-slate-400">Memuat menu…</div>;
  const show = (label: string) => (event: { currentTarget: HTMLElement }) => {
    if (!collapsed) return;
    const box = event.currentTarget.getBoundingClientRect();
    setTip({ label, top: box.top + box.height / 2 });
  };
  return (
    <nav aria-label="29 menu pengelolaan" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4" onScroll={() => setTip(null)}>
      {catalog.groups.map(group => (
        <div key={group.id} className="mt-3">
          {collapsed
            ? <div className="mx-2 mb-1 border-t border-white/10" aria-hidden="true" />
            : <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">{group.label}</p>}
          {catalog.menus.filter(menu => menu.group === group.id).map(menu => {
            const Icon = menuIcon(menu.slug);
            const planned = menu.availability === 'PLANNED';
            const label = `${String(menu.no).padStart(2, '0')} ${menu.title}${planned ? ' (segera)' : ''}`;
            return (
              <NavLink key={menu.slug} to={`/direktur/${menu.slug}`} onClick={onNavigate} aria-label={collapsed ? label : undefined}
                onMouseEnter={show(label)} onFocus={show(label)} onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)}
                className={({ isActive }) => `group relative flex items-start gap-3 rounded-lg py-2 pr-2 text-sm leading-snug transition-colors ${collapsed ? 'justify-center pl-2' : 'pl-3'} ${isActive ? 'bg-[#d9b45b]/15 text-[#f1d98f]' : planned ? 'text-slate-400 hover:bg-white/5' : 'text-slate-100 hover:bg-white/5'}`}>
                {({ isActive }) => (
                  <>
                    {isActive && <span aria-hidden="true" className="absolute inset-y-1.5 left-0 w-1 rounded-full bg-[#d4af37]" />}
                    <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    {!collapsed && (
                      <>
                        <span className="min-w-0 flex-1"><span className="mr-1.5 text-[10px] text-slate-500">{String(menu.no).padStart(2, '0')}</span>{menu.title}</span>
                        {planned && <span className="mt-0.5 shrink-0 rounded border border-slate-600 px-1 text-[9px] uppercase text-slate-400">Segera</span>}
                      </>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      ))}
      {collapsed && tip && (
        <div role="tooltip" style={{ top: tip.top }} className="pointer-events-none fixed left-[84px] z-[60] -translate-y-1/2 whitespace-nowrap rounded-md border border-[#d9b45b]/50 bg-[#0b1a3a] px-2.5 py-1.5 text-xs text-white shadow-lg">{tip.label}</div>
      )}
    </nav>
  );
}

function Footer({ name, onSignOut, collapsed = false }: { name?: string; onSignOut: () => void; collapsed?: boolean }) {
  return (
    <div className={`border-t border-[#d9b45b]/20 py-3 ${collapsed ? 'flex flex-col items-center gap-2 px-2' : 'px-4'}`}>
      <div className={`flex items-center ${collapsed ? '' : 'justify-between gap-2'}`}>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{name ?? 'Direktur'}</p>
            <p className="text-[11px] text-[#e7c978]">Direktur</p>
          </div>
        )}
        <button type="button" onClick={onSignOut} aria-label="Keluar" title="Keluar" className="rounded-lg border border-slate-600 p-2 text-slate-200 hover:border-[#d9b45b]"><LogOut className="h-4 w-4" /></button>
      </div>
      {!collapsed && (
        <p className="mt-2 text-[9px] leading-relaxed tracking-[0.12em] text-slate-500">TACTICAL EDUKASI<br />BELAJAR • BERLATIH • BERTUMBUH</p>
      )}
    </div>
  );
}
