import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('booknest_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('booknest_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('booknest_token')));

  const refreshProfile = useCallback(async () => {
    const activeToken = localStorage.getItem('booknest_token');
    if (!activeToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/accounts/profile/');
      setUser(data);
      localStorage.setItem('booknest_user', JSON.stringify(data));
    } catch {
      localStorage.removeItem('booknest_token');
      localStorage.removeItem('booknest_user');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (credentials) => {
    const { data } = await api.post('/accounts/login/', credentials);
    localStorage.setItem('booknest_token', data.token);
    localStorage.setItem('booknest_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const register = async (formData) => {
    const { data } = await api.post('/accounts/register/', formData);
    localStorage.setItem('booknest_token', data.token);
    localStorage.setItem('booknest_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    const activeToken = token || localStorage.getItem('booknest_token');
    localStorage.removeItem('booknest_token');
    localStorage.removeItem('booknest_user');
    setToken(null);
    setUser(null);

    if (activeToken) {
      try {
        await api.post(
          '/accounts/logout/',
          {},
          {
            headers: { Authorization: `Token ${activeToken}` },
            timeout: 3000,
          }
        );
      } catch {
        // Local session is already cleared
      }
    }
  };

  const updateProfile = async (profileData) => {
    const { data } = await api.put('/accounts/profile/', profileData);
    setUser(data.user);
    localStorage.setItem('booknest_user', JSON.stringify(data.user));
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin: Boolean(user?.is_staff),
        isSeller: Boolean(user?.role === 'seller' || user?.is_seller || user?.is_staff),
        role: user?.role || 'buyer',
        login,
        register,
        logout,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
