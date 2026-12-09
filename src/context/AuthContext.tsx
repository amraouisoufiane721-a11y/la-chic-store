import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { apiGet, apiPost, errorMessage } from '../lib/api';

/**
 * Authentification côté serveur uniquement. Le navigateur ne détient qu'un cookie
 * HttpOnly : aucun mot de passe, aucun secret, aucune vérification locale.
 */
type Status = 'checking' | 'authenticated' | 'anonymous';

interface SessionResponse {
  authenticated: boolean;
  username: string | null;
  setupRequired: boolean;
}

interface AuthContextValue {
  status: Status;
  isAuthenticated: boolean;
  setupRequired: boolean;
  username: string | null;
  login: (username: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('checking');
  const [setupRequired, setSetupRequired] = useState(false);
  const [username, setUsername] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const s = await apiGet<SessionResponse>('/api/auth/session');
      setSetupRequired(s.setupRequired);
      setUsername(s.username);
      setStatus(s.authenticated ? 'authenticated' : 'anonymous');
    } catch {
      setStatus('anonymous');
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (user: string, password: string): Promise<string | null> => {
      try {
        await apiPost('/api/auth/login', { username: user, password });
        await refresh();
        return null;
      } catch (err) {
        return errorMessage(err);
      }
    },
    [refresh]
  );

  const logout = useCallback(async () => {
    try {
      await apiPost('/api/auth/logout');
    } finally {
      setStatus('anonymous');
      setUsername(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      isAuthenticated: status === 'authenticated',
      setupRequired,
      username,
      login,
      logout,
      refresh,
    }),
    [status, setupRequired, username, login, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
