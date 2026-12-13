import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { ThemeContext } from "@/components/common/themeContext";

type Theme = "dark" | "light";
// The legacy key also stored the old automatic dark default.
const THEME_STORAGE_KEY = "tactical-education-theme-choice";

function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [temporaryLightMode, setTemporaryLightMode] = useState(false);
  const { pathname } = useLocation();
  const isAutoLightPath =
    pathname === "/app/latihan/tryout/mulai" ||
    pathname === "/app/latihan-soal/mulai" ||
    pathname === "/app/ujian/tryout/mulai" ||
    pathname === "/app/ujian/soal/mulai" ||
    pathname === "/live/join" ||
    pathname.startsWith("/live/play/") ||
    pathname.startsWith("/admin/live-quiz/host/") ||
    pathname.startsWith("/mentor/live-quiz/host/");
  const isAutoLightRoute = isAutoLightPath || temporaryLightMode;
  const activeTheme: Theme = isAutoLightRoute ? "light" : theme;

  useLayoutEffect(() => {
    const isDark = activeTheme === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = activeTheme;
  }, [activeTheme]);

  const value = useMemo(
    () => ({
      theme,
      activeTheme,
      isAutoLightRoute,
      setTemporaryLightMode,
      toggleTheme: () => {
        const next = theme === "dark" ? "light" : "dark";
        setTheme(next);
        try {
          window.localStorage.setItem(THEME_STORAGE_KEY, next);
        } catch {
          // The manual choice still applies to this visit.
        }
      },
    }),
    [activeTheme, isAutoLightRoute, setTemporaryLightMode, theme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
