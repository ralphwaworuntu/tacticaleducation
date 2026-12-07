import { useContext } from "react";
import { ThemeContext } from "@/components/common/themeContext";

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context)
    throw new Error("useTheme harus digunakan di dalam ThemeProvider.");
  return context;
}
