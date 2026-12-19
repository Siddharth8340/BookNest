import axios from 'axios';
import Cookies from 'js-cookie';

export const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api(?:\/.*)?$/, '');
const API_BASE_URL = `${BASE_URL}/api`;
const ACCESS_COOKIE = 'booknest_access';
const REFRESH_COOKIE = 'booknest_refresh';

export const apiUrl = (path) => `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
export const getAccessToken = () => Cookies.get(ACCESS_COOKIE) || '';
export const getRefreshToken = () => Cookies.get(REFRESH_COOKIE) || '';
export const saveTokens = ({ access, refresh }) => {
  const options = { sameSite: 'Lax', secure: window.location.protocol === 'https:', expires: 7 };
  if (access) Cookies.set(ACCESS_COOKIE, access, options);
  if (refresh) Cookies.set(REFRESH_COOKIE, refresh, { ...options, expires: 14 });
};
export const clearTokens = () => {
  Cookies.remove(ACCESS_COOKIE);
  Cookies.remove(REFRESH_COOKIE);
  localStorage.removeItem('booknest_token');
  localStorage.removeItem('booknest_user');
};

const client = axios.create({ baseURL: API_BASE_URL, headers: { 'Content-Type': 'application/json' } });
let refreshRequest;

client.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

function normalizeMoney(data) {
  if (Array.isArray(data)) return data.map(normalizeMoney);
  if (!data || typeof data !== 'object') return data;
  const moneyFields = new Set(['price', 'book_price', 'subtotal', 'total_price', 'total_amount', 'total_revenue', 'revenue', 'total']);
  return Object.fromEntries(Object.entries(data).map(([key, value]) => {
    if (moneyFields.has(key) && value !== '' && value != null && Number.isFinite(Number(value))) return [key, Number(value)];
    return [key, normalizeMoney(value)];
  }));
}

client.interceptors.response.use((response) => {
  response.data = normalizeMoney(response.data);
  return response;
}, async (error) => {
  const original = error.config;
  if (error.response?.status === 401 && original && !original._retried && getRefreshToken() && !original.url?.includes('/users/login/')) {
    original._retried = true;
    try {
      refreshRequest ||= axios.post(apiUrl('/users/token/refresh/'), { refresh: getRefreshToken() });
      const { data } = await refreshRequest;
      saveTokens({ access: data.access, refresh: data.refresh || getRefreshToken() });
      refreshRequest = null;
      original.headers.Authorization = `Bearer ${data.access}`;
      return client(original);
    } catch (refreshError) {
      refreshRequest = null;
      clearTokens();
      return Promise.reject(refreshError);
    }
  }
  return Promise.reject(error);
});

export async function apiFetch(path, options = {}) {
  const response = await client.request({
    url: path,
    method: options.method || 'GET',
    data: options.body ?? options.data,
    headers: options.headers,
    params: options.params,
    signal: options.signal,
  });
  return response;
}

const api = {
  get: (path, options) => apiFetch(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiFetch(path, { ...options, body, method: 'POST' }),
  put: (path, body, options) => apiFetch(path, { ...options, body, method: 'PUT' }),
  patch: (path, body, options) => apiFetch(path, { ...options, body, method: 'PATCH' }),
  delete: (path, options) => apiFetch(path, { ...options, method: 'DELETE' }),
};

export default api;
