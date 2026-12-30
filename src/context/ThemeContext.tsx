"use client";

import React, { createContext, useContext, useEffect } from "react";

interface ThemeContextType {
  dark: boolean;
  toggleDark: () => void;
}

// The site is dark only. There is no light mode and no way to switch to it.
const ThemeContext = createContext<ThemeContextType>({
  dark: true,
  toggleDark: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.add("dark");
    try {
      localStorage.removeItem("aquatic_emerald_theme");
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ dark: true, toggleDark: () => {} }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
