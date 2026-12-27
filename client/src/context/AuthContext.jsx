import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api.js';
import { useToast } from './ToastContext.jsx';

const AuthContext = createContext(null);

/**
 * Helper to decode JWT payload safely
 */
function decodeJwtPayload(token) {
  if (!token) return null;
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    console.error('Failed to parse JWT payload', e);
    return null;
  }
}

export function AuthProvider({ children }) {
  const { addToast } = useToast();
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('auth_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem('auth_access_token') || null);
  const [refreshToken, setRefreshToken] = useState(() => localStorage.getItem('auth_refresh_token') || null);
  const [tokenPayload, setTokenPayload] = useState(() => decodeJwtPayload(localStorage.getItem('auth_access_token')));
  const [tokenSecondsRemaining, setTokenSecondsRemaining] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Update token payload whenever accessToken changes
  useEffect(() => {
    if (accessToken) {
      const decoded = decodeJwtPayload(accessToken);
      setTokenPayload(decoded);
    } else {
      setTokenPayload(null);
      setTokenSecondsRemaining(null);
    }
  }, [accessToken]);

  // Token expiration countdown ticker
  useEffect(() => {
    if (!tokenPayload || !tokenPayload.exp) {
      setTokenSecondsRemaining(null);
      return;
    }

    const updateTimer = () => {
      const now = Math.floor(Date.now() / 1000);
      const remaining = Math.max(0, tokenPayload.exp - now);
      setTokenSecondsRemaining(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [tokenPayload]);

  // Initial authentication check & user synchronization
  useEffect(() => {
    async function initAuth() {
      if (accessToken) {
        try {
          const res = await api.getMe();
          if (res.success && res.user) {
            setUser(res.user);
            localStorage.setItem('auth_user', JSON.stringify(res.user));
          }
        } catch (err) {
          console.warn('Initial session check failed:', err.message);
          if (refreshToken) {
            try {
              const refreshRes = await api.refresh();
              if (refreshRes.success && refreshRes.accessToken) {
                setAccessToken(refreshRes.accessToken);
                api.setTokens(refreshRes.accessToken);
                setUser(refreshRes.user);
                localStorage.setItem('auth_user', JSON.stringify(refreshRes.user));
              }
            } catch {
              logout(false);
            }
          } else {
            logout(false);
          }
        }
      }
      setIsLoading(false);
    }

    initAuth();

    // Listen to session expired event from API interceptor
    const handleExpired = () => {
      logout(false);
      addToast('Session Expired', 'Your session has ended. Please log in again.', 'warning');
    };

    window.addEventListener('auth:session_expired', handleExpired);
    return () => window.removeEventListener('auth:session_expired', handleExpired);
  }, []);

  const login = async (email, password) => {
    try {
      const res = await api.login({ email, password });
      if (res.success) {
        api.setTokens(res.accessToken, res.refreshToken);
        setAccessToken(res.accessToken);
        setRefreshToken(res.refreshToken);
        setUser(res.user);
        localStorage.setItem('auth_user', JSON.stringify(res.user));
        addToast('Welcome Back!', `Logged in successfully as ${res.user.name}`, 'success');
        return { success: true };
      }
    } catch (err) {
      addToast('Authentication Failed', err.message || 'Invalid email or password', 'error');
      return { success: false, error: err.message };
    }
  };

  const register = async (formData) => {
    try {
      const res = await api.register(formData);
      if (res.success) {
        api.setTokens(res.accessToken, res.refreshToken);
        setAccessToken(res.accessToken);
        setRefreshToken(res.refreshToken);
        setUser(res.user);
        localStorage.setItem('auth_user', JSON.stringify(res.user));
        addToast('Registration Successful', `Account created for ${res.user.name}`, 'success');
        return { success: true };
      }
    } catch (err) {
      addToast('Registration Failed', err.message || 'Could not complete registration', 'error');
      return { success: false, error: err.message };
    }
  };

  const refreshSession = async () => {
    try {
      const res = await api.refresh();
      if (res.success && res.accessToken) {
        api.setTokens(res.accessToken);
        setAccessToken(res.accessToken);
        if (res.user) {
          setUser(res.user);
          localStorage.setItem('auth_user', JSON.stringify(res.user));
        }
        addToast('Token Refreshed', 'Successfully renewed your JWT access token.', 'success');
        return { success: true };
      }
    } catch (err) {
      addToast('Refresh Failed', err.message || 'Could not renew token.', 'error');
      return { success: false, error: err.message };
    }
  };

  const logout = async (notify = true) => {
    try {
      if (accessToken) {
        await api.logout().catch(() => {});
      }
    } finally {
      api.clearTokens();
      setAccessToken(null);
      setRefreshToken(null);
      setUser(null);
      setTokenPayload(null);
      if (notify) {
        addToast('Logged Out', 'You have been safely signed out.', 'info');
      }
    }
  };

  const updateUser = (updated) => {
    setUser(updated);
    localStorage.setItem('auth_user', JSON.stringify(updated));
  };

  const value = {
    user,
    role: user?.role || null,
    accessToken,
    refreshToken,
    tokenPayload,
    tokenSecondsRemaining,
    isAuthenticated: !!user && !!accessToken,
    isLoading,
    login,
    register,
    logout,
    refreshSession,
    updateUser
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
