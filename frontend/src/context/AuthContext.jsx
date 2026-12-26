import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { apiRequest } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const generation = useRef(0);

  const checkSession = useCallback(async () => {
    const id = ++generation.current;
    try {
      const data = await apiRequest('/auth/me.php');
      if (id !== generation.current) return;
      setSessionError('');
      setUser(data.authenticated ? data.user : null);
    } catch (error) {
      if (id !== generation.current) return;
      setSessionError(error.message);
    } finally {
      if (id === generation.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
    return () => { generation.current += 1; };
  }, [checkSession]);

  const login = async (email, password) => {
    const id = ++generation.current;
    try {
      const data = await apiRequest('/auth/login.php', {
        method: 'POST', body: { email, password },
      });
      const session = await apiRequest('/auth/me.php');
      if (!session.authenticated) throw new Error('La session n’a pas pu être enregistrée. Vérifiez les cookies de votre navigateur.');
      if (id === generation.current) {
        setUser(session.user);
        setSessionError('');
      }
      return { ...data, user: session.user };
    } finally {
      if (id === generation.current) setLoading(false);
    }
  };

  const register = async (formData) => {
    return apiRequest('/auth/register.php', {
      method: 'POST',
      body: formData,
    });
  };

  const logout = async () => {
    const id = ++generation.current;
    try {
      await apiRequest('/auth/logout.php', { method: 'POST' });
      if (id === generation.current) {
        setUser(null);
        setSessionError('');
      }
    } finally {
      if (id === generation.current) setLoading(false);
    }
  };

  const updateUser = (updated) => {
    setUser((prev) => ({ ...(prev || {}), ...updated }));
  };

  return (
    <AuthContext.Provider value={{ user, loading, sessionError, login, register, logout, checkSession, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
