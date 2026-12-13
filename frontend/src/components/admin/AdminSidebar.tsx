import { NavLink, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  BookOpen,
  Calculator,
  CalendarDays,
  ClipboardList,
  FolderOpen,
  LayoutDashboard,
  Mail,
  Megaphone,
  Package,
  ShieldCheck,
  Trophy,
  UserCog,
  Users,
  LayoutTemplate,
  BadgeCheck,
  FileText,
  Eye,
  Radio,
  ListChecks,
  History,
  Settings2,
} from "lucide-react";
import { adminMenu, mentorMenu, sectionContainsPath } from "@/constants/navigation";
import { BrandMark } from "@/components/common/BrandMark";
import { CollapsibleNavSection } from "@/components/navigation/CollapsibleNavSection";
import { SidebarToggleButton } from "@/components/dashboard/SidebarToggleButton";
import { cn } from "@/utils/cn";
import { useAuth } from "@/hooks/useAuth";
import { useAdminSidebarStore } from "@/store/adminSidebar";

const menuIcons: Record<string, LucideIcon> = {
  "/mentor/absensi/harian": CalendarDays,
  "/admin/absensi/harian": CalendarDays,
  "/mentor/absensi": ClipboardList,
  "/admin/absensi": ClipboardList,
  "/admin/absensi/siswa": Users,
  "/admin/absensi/pelajaran": BookOpen,
  "/admin/absensi/mentor": UserCog,
  "/admin/absensi/rekap": BarChart3,
  "/mentor/ranking": Trophy,
  "/mentor/exam-control": ClipboardList,
  "/admin/blokir": ShieldCheck,
  "/mentor/blokir": ShieldCheck,
  "/mentor/live-quiz": Radio,
  "/mentor/reset-password": UserCog,
  "/admin/dashboard": LayoutDashboard,
  "/mentor/dashboard": LayoutDashboard,
  "/admin/overview": LayoutDashboard,
  "/admin/landing": LayoutTemplate,
  "/admin/announcements": Megaphone,
  "/admin/reporting": BarChart3,
  "/admin/ranking": Trophy,
  "/admin/reset-password/admin": ShieldCheck,
  "/admin/reset-password/mentor": UserCog,
  "/admin/contacts": Mail,
  "/admin/exam-control": ShieldCheck,
  "/admin/live-quiz": Radio,
  "/admin/live-quiz/kuis": ListChecks,
  "/admin/live-quiz/riwayat": History,
  "/admin/live-quiz/pengaturan": Settings2,
  "/admin/tryouts": ClipboardList,
  "/admin/word-converter": FileText,
  "/admin/practice": BookOpen,
  "/admin/kecermatan": Eye,
  "/admin/materials": FolderOpen,
  "/admin/calculators": Calculator,
  "/admin/commerce": Package,
  "/admin/activation": BadgeCheck,
  "/admin/monitoring": Users,
  "/admin/users": UserCog,
};

type AdminSidebarNavLinkProps = {
  to: string;
  label: string;
  end?: boolean;
  onNavigate?: () => void;
};

function AdminSidebarNavLink({
  to,
  label,
  end,
  onNavigate,
}: AdminSidebarNavLinkProps) {
  const Icon = menuIcons[to] ?? LayoutDashboard;

  return (
    <NavLink
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "group flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-all duration-200 hover:translate-x-0.5",
          isActive
            ? "bg-brand-600 text-white shadow-md shadow-brand-600/20"
            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
              isActive
                ? "bg-white/15 text-white"
                : "bg-slate-100 text-slate-500 group-hover:bg-brand-50 group-hover:text-brand-600",
            )}
          >
            <Icon className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
          </span>
          <span className="truncate">{label}</span>
        </>
      )}
    </NavLink>
  );
}

type AdminSidebarPanelProps = {
  onNavigate?: () => void;
  showDesktopToggle?: boolean;
  onToggleDesktop?: () => void;
  onToggleMobile?: () => void;
  showMobileToggle?: boolean;
  mobileMenu?: boolean;
};

function AdminSidebarPanel({
  onNavigate,
  showDesktopToggle = false,
  onToggleDesktop,
  onToggleMobile,
  showMobileToggle = false,
  mobileMenu = false,
}: AdminSidebarPanelProps) {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-slate-100 px-3 py-3.5 sm:px-4">
        <div className="flex items-center gap-2">
          <BrandMark
            size="sm"
            variant="compact"
            showTagline={false}
            framed
            className="min-w-0 flex-1"
          />
          {showDesktopToggle && onToggleDesktop ? (
            <SidebarToggleButton
              onClick={onToggleDesktop}
              className="hidden shrink-0 lg:inline-flex"
              ariaLabel="Sembunyikan sidebar"
            />
          ) : null}
          {showMobileToggle && onToggleMobile ? (
            <SidebarToggleButton
              onClick={onToggleMobile}
              className="shrink-0 lg:hidden"
              ariaLabel="Tutup menu"
            />
          ) : null}
        </div>
        <span className="mt-2.5 inline-flex rounded-full bg-slate-900 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
          {user?.name ?? "Administrator"}
        </span>
      </div>

      <nav className="sidebar-nav min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 py-3">
        {(user?.role === "MENTOR" ? mentorMenu : adminMenu).map((section) => (
          <CollapsibleNavSection
            key={section.title}
            title={section.title}
            active={
              sectionContainsPath(section, location.pathname) ||
              (mobileMenu && user?.role === "MENTOR")
            }
          >
            {section.items.map((item) => (
              <AdminSidebarNavLink
                key={item.to}
                to={item.to}
                label={item.label}
                end={item.exact}
                onNavigate={onNavigate}
              />
            ))}
          </CollapsibleNavSection>
        ))}
      </nav>

      <div className="shrink-0 border-t border-slate-100 px-4 py-4">
        <div className="rounded-xl bg-slate-50 px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-slate-800">
            {user?.name ?? "Administrator"}
          </p>
          <p className="truncate text-[11px] text-slate-500">{user?.email}</p>
        </div>
      </div>
    </div>
  );
}

export function AdminSidebar() {
  const isOpen = useAdminSidebarStore((state) => state.isOpen);
  const isMobileOpen = useAdminSidebarStore((state) => state.isMobileOpen);
  const toggle = useAdminSidebarStore((state) => state.toggle);
  const toggleMobile = useAdminSidebarStore((state) => state.toggleMobile);
  const setMobileOpen = useAdminSidebarStore((state) => state.setMobileOpen);

  useEffect(() => {
    if (!isMobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileOpen]);

  return (
    <>
      <aside
        className={cn(
          "relative z-10 hidden h-full shrink-0 flex-col border-r border-slate-200 bg-white shadow-sm transition-[width] duration-200 ease-in-out lg:flex",
          isOpen ? "w-64" : "w-0 overflow-hidden border-r-0 shadow-none",
        )}
      >
        <div className="flex h-full min-h-0 min-w-64 flex-col">
          <AdminSidebarPanel showDesktopToggle onToggleDesktop={toggle} />
        </div>
      </aside>

      {typeof document !== "undefined" &&
        createPortal(
          isMobileOpen ? (
            <>
              <button
                type="button"
                aria-label="Tutup menu"
                className="te-fade-in fixed inset-0 z-[60] bg-slate-950/55 touch-none lg:hidden"
                onClick={() => setMobileOpen(false)}
              />
              <aside
                className="te-slide-in-left fixed inset-y-0 left-0 z-[70] flex h-[100dvh] max-h-[100dvh] w-[min(18rem,92vw)] flex-col overflow-hidden border-r border-slate-200 bg-white shadow-2xl shadow-slate-950/20 lg:hidden"
                style={{
                  paddingTop: "env(safe-area-inset-top)",
                  paddingBottom: "env(safe-area-inset-bottom)",
                }}
              >
                <AdminSidebarPanel
                  showMobileToggle
                  onToggleMobile={toggleMobile}
                  onNavigate={() => setMobileOpen(false)}
                  mobileMenu
                />
              </aside>
            </>
          ) : null,
          document.body,
        )}
    </>
  );
}

