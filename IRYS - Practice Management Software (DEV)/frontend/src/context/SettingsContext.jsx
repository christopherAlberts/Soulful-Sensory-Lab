import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const DEFAULTS = {
  theme: 'light',
  calendar_show_weekends: false,
  appointment_show_time: false,
  appointment_show_date: true,
  calendar_categories: null,
  sidebar_open: true,
  calendar_timeslots: true,
  calendar_start_hour: 7,
  calendar_time_interval: 60,
  ics_max_file_size_mb: 5,
};

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setSettings(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    axios
      .get(`${API_URL}/settings`)
      .then(({ data }) => setSettings({ ...DEFAULTS, ...data }))
      .catch(() => setSettings({ ...DEFAULTS }))
      .finally(() => setLoading(false));
  }, [user?.id]);

  const updateSetting = useCallback(async (key, value) => {
    if (!user) return;
    const next = { ...settings, [key]: value };
    setSettings(next);
    try {
      await axios.patch(`${API_URL}/settings`, { [key]: value });
    } catch (err) {
      setSettings(settings);
      throw err;
    }
  }, [user, settings]);

  const updateSettings = useCallback(async (partial) => {
    if (!user || !partial || typeof partial !== 'object') return;
    const next = { ...settings, ...partial };
    setSettings(next);
    try {
      await axios.patch(`${API_URL}/settings`, partial);
    } catch (err) {
      setSettings(settings);
      throw err;
    }
  }, [user, settings]);

  const value = {
    settings,
    loading,
    updateSetting,
    updateSettings,
    get: (key) => (settings && key in settings ? settings[key] : DEFAULTS[key]),
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
