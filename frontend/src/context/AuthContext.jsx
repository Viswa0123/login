import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/api';
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/authService';
import { AuthContext } from './contexts';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showSuccess, showError, showInfo } = useToast();

  const refreshUser = useCallback(async () => {
    try {
      const data = await getCurrentUser();
      setUser(data.user || null);
      return data.user || null;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    const initAuth = async () => {
      try {
        const data = await getCurrentUser();
        if (active) setUser(data.user || null);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    };
    initAuth();
    return () => {
      active = false;
    };
  }, []);

  const register = useCallback(
    async (payload) => {
      const data = await registerUser(payload);
      showSuccess(data.message || 'Account created! Please sign in.');
      return data;
    },
    [showSuccess]
  );

  const login = useCallback(
    async (credentials) => {
      const data = await loginUser(credentials);
      setUser(data.user);
      showSuccess(`Welcome back, ${data.user.name}!`);
      return data;
    },
    [showSuccess]
  );

  const logout = useCallback(async () => {
    try {
      await logoutUser();
      showInfo('Signed out successfully.');
    } catch (error) {
      showError(extractErrorMessage(error, 'Signed out locally.'));
    } finally {
      setUser(null);
    }
  }, [showInfo, showError]);

  const updateUserState = useCallback((updatedUser) => {
    setUser(updatedUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'ADMIN',
      login,
      register,
      logout,
      refreshUser,
      updateUserState,
    }),
    [user, loading, login, register, logout, refreshUser, updateUserState]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
