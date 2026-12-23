import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { publicNavLinks } from "@/constants/navigation";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/common/BrandMark";
import { cn } from "@/utils/cn";
import { useAuth } from "@/hooks/useAuth";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { FloatingWhatsapp } from "@/components/sections/FloatingWhatsapp";

export function Navbar() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const panel = menu.current;
    if (!open || !panel) return;
    const desktop = window.matchMedia("(min-width: 1120px)");
    const closeMenu = () => setOpen(false);
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    desktop.addEventListener("change", closeMenu);
    panel.showModal();
    return () => {
      desktop.removeEventListener("change", closeMenu);
      document.documentElement.style.overflow = previousOverflow;
      panel.close();
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white shadow-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2.5 max-[359px]:gap-1 max-[359px]:px-2 sm:gap-3 sm:py-3">
        <BrandMark href="/" size="sm" tagline="Bimbel & Tryout Center" className="max-[389px]:[&_.truncate]:hidden max-[359px]:gap-1" framed />

        <nav className="hidden shrink-0 gap-4 whitespace-nowrap text-sm font-medium text-slate-600 min-[1120px]:flex">
          {publicNavLinks.map((link) => (
            <NavLink
              key={link.href}
              to={link.href}
              className={({ isActive }) =>
                cn(
                  "relative py-3 transition-colors after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-cyan-500 after:transition-transform after:duration-200 hover:text-brand-600",
                  (isActive || pathname === link.href) &&
                    "font-semibold text-brand-600 after:scale-x-100",
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 min-[1120px]:flex">
          <ThemeToggle />
          {isAuthenticated ? (
            <Button variant="outline" asChild>
              <Link to="/app">Buka Dashboard</Link>
            </Button>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link to="/auth/login">Login</Link>
              </Button>
              <Button asChild>
                <Link to="/auth/register">Daftar</Link>
              </Button>
            </>
          )}
        </div>

        {!open && <FloatingWhatsapp />}
        <div className="flex shrink-0 items-center gap-2 min-[1120px]:hidden">
          <ThemeToggle className="h-11 w-11" />
          <button
            type="button"
            className="rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100"
            onClick={() => setOpen(true)}
            aria-label="Buka menu"
            aria-haspopup="dialog"
            aria-expanded={open}
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </div>

      {open ? (
        <dialog
          ref={menu}
          className="fixed inset-0 m-0 h-dvh max-h-full w-full max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-slate-950/50"
          aria-label="Menu utama"
          onCancel={() => setOpen(false)}
        >
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 w-full"
            tabIndex={-1}
            onClick={() => setOpen(false)}
          />
          <div className="te-drop-in relative flex max-h-full flex-col border-b border-slate-100 bg-white shadow-2xl shadow-slate-950/15">
            <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-2.5">
              <Link to="/" onClick={() => setOpen(false)}>
                <BrandMark size="sm" tagline="Bimbel & Tryout Center" framed />
              </Link>
              <button
                type="button"
                className="shrink-0 rounded-xl p-2.5 text-slate-600 transition hover:bg-slate-100"
                onClick={() => setOpen(false)}
                aria-label="Tutup menu"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="min-h-0 overflow-y-auto overscroll-contain border-t border-slate-100 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">
              <div className="mb-2 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
                <span>Tampilan</span>
                <ThemeToggle />
              </div>
              <nav className="flex flex-col gap-1 py-2 text-sm font-semibold text-slate-800">
                {publicNavLinks.map((link) => (
                  <NavLink
                    key={link.href}
                    to={link.href}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "rounded-xl px-3 py-3 text-slate-800 hover:bg-slate-50",
                        isActive && "bg-brand-50 text-brand-700",
                      )
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
              </nav>
              <div className="mt-2 flex gap-2 [&>a]:flex-1">
                {isAuthenticated ? (
                  <Button asChild>
                    <Link to="/app" onClick={() => setOpen(false)}>
                      Buka Dashboard
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button variant="outline" asChild>
                      <Link to="/auth/login" onClick={() => setOpen(false)}>
                        Login
                      </Link>
                    </Button>
                    <Button asChild>
                      <Link to="/auth/register" onClick={() => setOpen(false)}>
                        Daftar
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </dialog>
      ) : null}
    </header>
  );
}
