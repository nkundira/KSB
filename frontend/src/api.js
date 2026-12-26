import axios from 'axios';

const isNative = typeof window !== 'undefined' && !!window.Capacitor?.isNativePlatform?.();
const DEFAULT_API_URL = (import.meta.env.VITE_API_URL || (isNative ? '' : 'http://localhost:4000/api')).replace(/\/$/, '');

export function getApiBaseUrl() {
  const saved = (localStorage.getItem('ksb_api_url') || '').trim().replace(/\/$/, '');
  const isNative = typeof window !== 'undefined' && !!window.Capacitor?.isNativePlatform?.();
  if (saved && !(isNative && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(saved))) return saved;
  return DEFAULT_API_URL;
}

export function setApiBaseUrl(url) {
  const clean = (url || '').trim().replace(/\/$/, '');
  if (clean) localStorage.setItem('ksb_api_url', clean);
  else localStorage.removeItem('ksb_api_url');
  api.defaults.baseURL = getApiBaseUrl();
}

const api = axios.create({
  baseURL: getApiBaseUrl(),
});

api.interceptors.request.use((config) => {
  config.baseURL = getApiBaseUrl();
  const token = localStorage.getItem('ksb_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      localStorage.removeItem('ksb_token');
      localStorage.removeItem('ksb_user');
      window.dispatchEvent(new Event('ksb:unauthorized'));
    }
    return Promise.reject(err);
  }
);

export default api;
