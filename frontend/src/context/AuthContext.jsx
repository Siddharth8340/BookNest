import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { clearTokens, getAccessToken, getRefreshToken, saveTokens } from '../services/api';

const AuthContext = createContext(null);
const withRole = (user) => user ? { ...user, role: user.user_type === 'seller' ? 'seller' : 'buyer', is_seller: user.user_type === 'seller' } : null;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(getAccessToken);
  const [loading, setLoading] = useState(Boolean(getAccessToken() || getRefreshToken()));

  const refreshProfile = useCallback(async () => {
    if (!getAccessToken() && !getRefreshToken()) { setUser(null); setToken(null); setLoading(false); return; }
    try {
      const { data } = await api.get('/users/me/');
      const normalized = withRole(data);
      setUser(normalized);
      setToken(getAccessToken());
      localStorage.setItem('booknest_user', JSON.stringify(normalized));
    } catch {
      clearTokens(); setUser(null); setToken(null);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { refreshProfile(); }, [refreshProfile]);

  const login = async ({ username, password }) => {
    const { data } = await api.post('/users/login/', { username, password });
    saveTokens(data);
    setToken(data.access);
    const profile = withRole((await api.get('/users/me/')).data);
    setUser(profile);
    localStorage.setItem('booknest_user', JSON.stringify(profile));
    return { ...data, user: profile };
  };

  const register = async (data) => {
    const payload = {
      username: data.username,
      email: data.email,
      password: data.password,
      confirm_password: data.confirmPassword || data.password2,
      user_type: data.user_type || (data.role === 'seller' ? 'seller' : 'reader'),
    };
    return (await api.post('/users/register/', payload)).data;
  };

  const logout = async () => {
    const refresh = getRefreshToken();
    if (refresh && getAccessToken()) {
      try { await api.post('/users/logout/', { refresh }); } catch { /* End local session even if the server session expired. */ }
    }
    clearTokens(); setToken(null); setUser(null);
  };

  const updateProfile = async (profileData) => {
    const { data } = await api.put('/accounts/profile/', profileData);
    const normalized = withRole(data.user);
    setUser(normalized);
    localStorage.setItem('booknest_user', JSON.stringify(normalized));
    return data;
  };

  return <AuthContext.Provider value={{ user, token, loading, isAuthenticated: Boolean(token && user), isAdmin: false, isSeller: user?.user_type === 'seller' || user?.role === 'seller', role: user?.user_type || 'reader', login, register, logout, updateProfile, refreshProfile }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
