import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useSettings } from './SettingsContext';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const { settings, get, updateSetting } = useSettings();
  const [theme, setThemeState] = useState('light');

  const themeFromSettings = settings ? get('theme') : 'light';
  useEffect(() => {
    setThemeState(themeFromSettings);
  }, [themeFromSettings]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const setTheme = useCallback((valueOrUpdater) => {
    setThemeState((prev) => {
      const next = typeof valueOrUpdater === 'function' ? valueOrUpdater(prev) : valueOrUpdater;
      updateSetting('theme', next).catch(() => {});
      return next;
    });
  }, [updateSetting]);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      updateSetting('theme', next).catch(() => {});
      return next;
    });
  }, [updateSetting]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
