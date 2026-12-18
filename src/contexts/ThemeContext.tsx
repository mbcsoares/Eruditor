import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Preferences } from '@capacitor/preferences';

type Theme = 'dark' | 'light';

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  setTheme: (theme: Theme) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  isDark: true,
  setTheme: async () => {},
  toggleTheme: async () => {},
});

export const useThemeContext = () => useContext(ThemeContext);

const STORAGE_KEY = 'eruditor_theme';

function getSystemTheme(): Theme {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return 'dark';
}

function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.setAttribute('content', theme);
  document.documentElement.style.colorScheme = theme;
}

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>('dark');

  useEffect(() => {
    const initTheme = async () => {
      try {
        const { value } = await Preferences.get({ key: STORAGE_KEY });
        if (value === 'light' || value === 'dark') {
          applyTheme(value);
          setThemeState(value);
          return;
        }
      } catch {}
      const system = getSystemTheme();
      applyTheme(system);
      setThemeState(system);
    };
    initTheme();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const handler = async (e: MediaQueryListEvent) => {
      try {
        const { value } = await Preferences.get({ key: STORAGE_KEY });
        if (value === 'light' || value === 'dark') return;
      } catch {}
      const newTheme: Theme = e.matches ? 'light' : 'dark';
      applyTheme(newTheme);
      setThemeState(newTheme);
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const setTheme = useCallback(async (newTheme: Theme) => {
    applyTheme(newTheme);
    setThemeState(newTheme);
    try {
      await Preferences.set({ key: STORAGE_KEY, value: newTheme });
    } catch {}
  }, []);

  const toggleTheme = useCallback(async () => {
    const newTheme: Theme = theme === 'dark' ? 'light' : 'dark';
    await setTheme(newTheme);
  }, [theme, setTheme]);

  return (
    <ThemeContext.Provider value={{ theme, isDark: theme === 'dark', setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export default ThemeProvider;
