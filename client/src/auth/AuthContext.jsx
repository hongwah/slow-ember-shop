import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';

// sessionStorage is cleared when the browser tab is closed,
// so the admin login does not stay around on a shared computer.
const STORAGE_KEY = 'slow-ember-admin-session';

const AuthContext = createContext(null);

// Reads the expiry time from the token. This is only used to log out
// on time in the browser: the server always checks the token itself.
function getTokenExpiry(token) {
  try {
    const payloadPart = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(payloadPart));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

function loadSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    if (typeof saved?.token === 'string' && getTokenExpiry(saved.token) > Date.now()) {
      return saved;
    }
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore unreadable storage and start logged out.
  }
  return null;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession);

  const logout = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await api.login(email, password);
    const nextSession = { token: data.token, email: data.admin.email };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
  }, []);

  // Log out automatically when the token expires.
  useEffect(() => {
    if (!session) {
      return undefined;
    }
    const timeLeft = getTokenExpiry(session.token) - Date.now();
    const timer = setTimeout(logout, Math.max(0, timeLeft));
    return () => clearTimeout(timer);
  }, [session, logout]);

  const value = useMemo(() => ({ session, login, logout }), [session, login, logout]);

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return auth;
}
