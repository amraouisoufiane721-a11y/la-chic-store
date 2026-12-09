import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { ADMIN_CONFIG, STORAGE_KEYS } from '../lib/config';
import { readStorage, removeStorage, writeStorage } from '../lib/storage';

/**
 * Authentification côté navigateur uniquement (prototype).
 * Voir src/lib/config.ts pour les limites de sécurité.
 */
interface AuthContextValue {
  isAuthenticated: boolean;
  login: (username: string, password: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.session, false)
  );

  const login = useCallback((username: string, password: string) => {
    const ok =
      username.trim().toLowerCase() === ADMIN_CONFIG.username.toLowerCase() &&
      password === ADMIN_CONFIG.password;
    if (ok) {
      setIsAuthenticated(true);
      writeStorage(STORAGE_KEYS.session, true);
    }
    return ok;
  }, []);

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    removeStorage(STORAGE_KEYS.session);
  }, []);

  return (
    <AuthContext.Provider value={{ isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
