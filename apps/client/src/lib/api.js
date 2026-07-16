import axios from 'axios';

const TOKEN_KEY = 'uc-token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// Relative baseURL: Vite proxies /api in dev, and the same build works in
// production when the API is served from the same origin.
export const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { response } = error;

    // An expired or revoked token should drop the session rather than leave the
    // UI in a half-authenticated state. Login failures are excluded so a wrong
    // password shows an error instead of reloading the page.
    const isLoginAttempt = error.config?.url?.includes('/auth/login');
    if (response?.status === 401 && !isLoginAttempt && tokenStore.get()) {
      tokenStore.clear();
      window.location.href = '/login?expired=1';
    }

    error.message = response?.data?.error || error.message || 'Network error';
    error.details = response?.data?.details;
    return Promise.reject(error);
  },
);
