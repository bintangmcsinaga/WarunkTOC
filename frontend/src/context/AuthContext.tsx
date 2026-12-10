import React, { createContext, useContext, useEffect, useState } from 'react';
import { adminApi, getStoredAdminToken, setStoredAdminToken } from '../api/client';
import type { AdminUser } from '../types';

interface AuthContextValue {
  admin: AdminUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getStoredAdminToken();
    if (!token) {
      setLoading(false);
      return;
    }

    adminApi
      .me()
      .then((res) => setAdmin(res.admin))
      .catch(() => {
        setStoredAdminToken(null);
        setAdmin(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (username: string, password: string) => {
    const res = await adminApi.login(username, password);
    setStoredAdminToken(res.token);
    setAdmin(res.admin);
  };

  const logout = async () => {
    await adminApi.logout();
    setStoredAdminToken(null);
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
