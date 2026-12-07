import { createContext } from "react";

type Theme = "dark" | "light";
type ThemeContextValue = {
  theme: Theme;
  activeTheme: Theme;
  isAutoLightRoute: boolean;
  setTemporaryLightMode: (active: boolean) => void;
  toggleTheme: () => void;
};

export const ThemeContext = createContext<ThemeContextValue | null>(null);
