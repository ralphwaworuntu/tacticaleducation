import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/common/useTheme";
import { cn } from "@/utils/cn";

export function ThemeToggle({ className }: { className?: string }) {
  const { activeTheme, isAutoLightRoute, toggleTheme } = useTheme();
  const nextThemeLabel = isAutoLightRoute
    ? "Mode terang otomatis saat pengerjaan"
    : activeTheme === "dark"
      ? "Aktifkan mode terang"
      : "Aktifkan mode gelap";
  const Icon = isAutoLightRoute || activeTheme === "dark" ? Sun : Moon;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      disabled={isAutoLightRoute}
      aria-label={nextThemeLabel}
      aria-pressed={activeTheme === "dark"}
      title={nextThemeLabel}
      className={cn(
        "theme-toggle inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white/75 text-slate-600 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:text-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 active:translate-y-0",
        className,
      )}
    >
      <Icon
        className="h-[17px] w-[17px] transition-transform duration-300"
        aria-hidden="true"
      />
      <span className="sr-only">{nextThemeLabel}</span>
    </button>
  );
}
