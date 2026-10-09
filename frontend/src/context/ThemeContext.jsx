import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { authService } from "../services";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem("finetrack_theme") || "light");
  const [institution, setInstitution] = useState(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("finetrack_theme", theme);
  }, [theme]);

  useEffect(() => {
    authService
      .publicSettings()
      .then((s) => setInstitution(s))
      .catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, institution, setInstitution }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

export default ThemeContext;
