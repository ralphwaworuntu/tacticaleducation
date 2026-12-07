import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { ThemeContext } from "@/components/common/themeContext";

type Theme = "dark" | "light";
const THEME_STORAGE_KEY = "tactical-education-theme";

function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "light" ? "light" : "dark";
  } catch {
    return "dark";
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
    pathname.startsWith("/admin/live-quiz/host/");
  const isAutoLightRoute = isAutoLightPath || temporaryLightMode;
  const activeTheme: Theme = isAutoLightRoute ? "light" : theme;

  useLayoutEffect(() => {
    const isDark = activeTheme === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = activeTheme;
  }, [activeTheme]);

  useLayoutEffect(() => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Theme still works for the current page when storage is unavailable.
    }
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      activeTheme,
      isAutoLightRoute,
      setTemporaryLightMode,
      toggleTheme: () =>
        setTheme((current) => (current === "dark" ? "light" : "dark")),
    }),
    [activeTheme, isAutoLightRoute, setTemporaryLightMode, theme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
