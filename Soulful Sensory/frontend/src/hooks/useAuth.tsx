import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '../api/client';

export interface PatientProfileSummary {
  id: string;
  therapistId: string | null;
  dateOfBirth: string | null;
  phone: string | null;
  lifeStage: string | null;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'PATIENT' | 'THERAPIST' | 'ADMIN';
  profileImageUrl?: string | null;
  updatedAt?: string;
  patientProfile?: PatientProfileSummary | null;
  therapistProfile?: { id: string } | null;
}

export type RegisterPayload =
  | {
      accountType: 'PATIENT';
      email: string;
      password: string;
      firstName: string;
      lastName: string;
      phone: string;
      dateOfBirth: string;
      lifeStage: string;
    }
  | {
      accountType: 'THERAPIST';
      email: string;
      password: string;
      firstName: string;
      lastName: string;
    };

const AuthContext = createContext<{
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterPayload) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
} | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }
    api<User>('/auth/me')
      .then(setUser)
      .catch(() => {
        localStorage.removeItem('token');
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const { user: u, token } = await api<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('token', token);
    setUser(u);
  };

  const register = async (data: RegisterPayload) => {
    const { user: u, token } = await api<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    localStorage.setItem('token', token);
    setUser(u);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  const refreshUser = async () => {
    const u = await api<User>('/auth/me');
    setUser(u);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
