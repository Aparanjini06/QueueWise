import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../../lib/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);
const KEY = 'queuewise_token';

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(KEY));
  const [staff, setStaff] = useState(null);
  const [notice, setNotice] = useState('');

  const logout = useCallback((reason = '') => {
    sessionStorage.removeItem(KEY);
    setToken(null); setStaff(null); setNotice(reason);
  }, []);

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    sessionStorage.setItem(KEY, data.accessToken);
    setNotice(''); setStaff(data.staff); setToken(data.accessToken);
  }

  // Attach the token, end the session on 401 or expiry, and restore the profile after a reload.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!token) return;
    const expired = () => logout('Your session expired. Please log in again.');
    let expiresAt;
    try { expiresAt = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp * 1000; }
    catch { expired(); return; }
    const req = api.interceptors.request.use((config) => { config.headers.Authorization = `Bearer ${token}`; return config; });
    const res = api.interceptors.response.use(undefined, (error) => {
      if (error.response?.status === 401) expired();
      return Promise.reject(error);
    });
    const timer = setTimeout(expired, Math.max(expiresAt - Date.now(), 0));
    setReady(true);
    api.get('/auth/me').then(({ data }) => setStaff(data.staff)).catch(() => {});
    return () => {
      clearTimeout(timer); setReady(false);
      api.interceptors.request.eject(req); api.interceptors.response.eject(res);
    };
  }, [token, logout]);

  return <AuthContext.Provider value={{ token, ready, staff, notice, login, logout }}>{children}</AuthContext.Provider>;
}
