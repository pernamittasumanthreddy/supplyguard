import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient, getStoredTokens, setStoredTokens } from '../services/api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  canWrite: boolean;
  isAdmin: boolean;
  login: (identifier: string, password: string) => Promise<User>;
  register: (payload: {
    username: string;
    email: string;
    password: string;
    first_name?: string;
    last_name?: string;
    department?: string;
    organization?: string;
    job_title?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshProfile = useCallback(async () => {
    const tokens = getStoredTokens();
    if (!tokens?.access) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await apiClient.get<User>('/auth/profile/');
      setUser(res.data);
    } catch {
      setStoredTokens(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const login = async (identifier: string, password: string) => {
    const res = await apiClient.post<{ user: User; tokens: { access: string; refresh: string } }>('/auth/login/', {
      identifier,
      password,
    });
    setStoredTokens(res.data.tokens);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload: {
    username: string;
    email: string;
    password: string;
    first_name?: string;
    last_name?: string;
    department?: string;
    organization?: string;
    job_title?: string;
  }) => {
    const res = await apiClient.post<{ user: User; tokens: { access: string; refresh: string } }>('/auth/register/', payload);
    setStoredTokens(res.data.tokens);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    const tokens = getStoredTokens();
    try {
      if (tokens?.access) {
        await apiClient.post('/auth/logout/', { refresh: tokens.refresh });
      }
    } catch {
      // Clear local session regardless
    } finally {
      setStoredTokens(null);
      setUser(null);
    }
  };

  const role = user?.role;
  const canWrite = role === 'admin' || role === 'procurement_manager';
  const isAdmin = role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        canWrite,
        isAdmin,
        login,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
