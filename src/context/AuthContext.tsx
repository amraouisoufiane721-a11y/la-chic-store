import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

/**
 * Authentification admin via Supabase Auth (email / mot de passe).
 * Si Supabase n'est pas configuré, bascule sur le mode local
 * (prototype — voir src/lib/config.ts pour les limites).
 */
interface AuthContextValue {
  isAuthenticated: boolean;
  isSupabaseAuth: boolean;
  login: (emailOrUsername: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [localAuth, setLocalAuth] = useState(false);
  const [ready, setReady] = useState(!isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setReady(true));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => subscription.unsubscribe();
  }, []);

  const login = useCallback(
    async (emailOrUsername: string, password: string): Promise<string | null> => {
      if (!isSupabaseConfigured) {
        // Fallback local (prototype uniquement)
        const { ADMIN_CONFIG } = await import('../lib/config');
        if (!ADMIN_CONFIG.password) {
          return 'Mode local : définissez VITE_LOCAL_ADMIN_PASSWORD (voir .env.local).';
        }
        const ok =
          emailOrUsername.trim().toLowerCase() === ADMIN_CONFIG.username.toLowerCase() &&
          password === ADMIN_CONFIG.password;
        if (ok) setLocalAuth(true);
        return ok ? null : 'Identifiants incorrects. Veuillez réessayer.';
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: emailOrUsername.trim(),
        password,
      });
      return error ? 'Connexion impossible : vérifiez votre email et mot de passe.' : null;
    },
    []
  );

  const logout = useCallback(async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setLocalAuth(false);
  }, []);

  const value: AuthContextValue = {
    isAuthenticated: Boolean(session) || localAuth,
    isSupabaseAuth: isSupabaseConfigured,
    login,
    logout,
  };

  // Évite un flash de redirection au chargement pendant la restauration de session.
  if (!ready) return null;

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
