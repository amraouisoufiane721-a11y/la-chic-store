import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

/**
 * Authentification admin via Supabase Auth (email / mot de passe).
 * Accès au Dashboard : uniquement les comptes ayant un rôle dans la table
 * public.admin_roles ('owner' ou 'store_admin'). Les autres sont déconnectés.
 * Si Supabase n'est pas configuré, bascule sur le mode local
 * (prototype — voir src/lib/config.ts pour les limites).
 */
export type AdminRole = 'owner' | 'store_admin';

const DENIED_MESSAGE = "Ce compte n'est pas autorisé à accéder à l'administration.";

interface AuthContextValue {
  isAuthenticated: boolean;
  isSupabaseAuth: boolean;
  role: AdminRole | null;
  isOwner: boolean;
  login: (emailOrUsername: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Lit le rôle admin du compte connecté (fonction SQL admin_role()). */
async function fetchRole(): Promise<AdminRole | null> {
  const { data, error } = await supabase.rpc('admin_role');
  if (error) return null;
  return data === 'owner' || data === 'store_admin' ? data : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<AdminRole | null>(null);
  const [localAuth, setLocalAuth] = useState(false);
  const [ready, setReady] = useState(!isSupabaseConfigured);

  /** Accepte la session seulement si le compte a un rôle ; sinon déconnexion. */
  const applySession = useCallback(async (newSession: Session | null): Promise<AdminRole | null> => {
    if (!newSession) {
      setSession(null);
      setRole(null);
      return null;
    }
    const r = await fetchRole();
    if (!r) {
      await supabase.auth.signOut();
      setSession(null);
      setRole(null);
      return null;
    }
    setSession(newSession);
    setRole(r);
    return r;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth
      .getSession()
      .then(({ data }) => applySession(data.session))
      .finally(() => setReady(true));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      void applySession(newSession);
    });
    return () => subscription.unsubscribe();
  }, [applySession]);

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
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailOrUsername.trim(),
        password,
      });
      if (error || !data.session) {
        return 'Connexion impossible : vérifiez votre email et mot de passe.';
      }
      // Vérifie le rôle avant de laisser entrer dans le Dashboard.
      const granted = await applySession(data.session);
      return granted ? null : DENIED_MESSAGE;
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setLocalAuth(false);
    setSession(null);
    setRole(null);
  }, []);

  const authorized = Boolean(session) && role !== null;

  const value: AuthContextValue = {
    isAuthenticated: authorized || localAuth,
    isSupabaseAuth: isSupabaseConfigured,
    role,
    isOwner: role === 'owner',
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
