import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { THEMES, THEME_ORDER } from "./themes.js";
import { store } from "../lib/utils.js";

const ThemeContext = createContext(null);
const KEY = "agriverse.theme";

/** Applies the selected theme as CSS variables on <html> and remembers it in localStorage. */
export function ThemeProvider({ children }) {
  const [id, setId] = useState(() => { const s = store.get(KEY); return THEMES[s] ? s : "botanical"; });
  useEffect(() => {
    const root = document.documentElement;
    Object.entries(THEMES[id].css).forEach(([k, v]) => root.style.setProperty(k, v));
    root.dataset.theme = id;
    root.style.colorScheme = id === "futuristic" ? "dark" : "light";
    store.set(KEY, id);
  }, [id]);
  const setTheme = useCallback((n) => { if (THEMES[n]) setId(n); }, []);
  const value = useMemo(() => ({ theme: THEMES[id], id, setTheme, themes: THEME_ORDER.map((k) => THEMES[k]), t3: THEMES[id].three }), [id, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useTheme() {
  const v = useContext(ThemeContext);
  if (!v) throw new Error("useTheme must be used inside ThemeProvider");
  return v;
}
