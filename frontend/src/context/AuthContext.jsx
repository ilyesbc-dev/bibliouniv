import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkSession = useCallback(async () => {
    try {
      const data = await apiRequest('/auth/me.php');
      setUser(data.authenticated ? data.user : null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = async (email, password) => {
    const data = await apiRequest('/auth/login.php', {
      method: 'POST',
      body: { email, password },
    });
    setUser(data.user);
    return data;
  };

  const register = async (formData) => {
    return apiRequest('/auth/register.php', {
      method: 'POST',
      body: formData,
    });
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout.php', { method: 'POST' });
    } finally {
      setUser(null);
    }
  };

  const updateUser = (updated) => {
    setUser((prev) => ({ ...(prev || {}), ...updated }));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, checkSession, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
