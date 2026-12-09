import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, ShieldAlert, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function AdminLoginPage() {
  const { status, setupRequired, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const created = Boolean((location.state as { created?: boolean } | null)?.created);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Connexion — Admin LA CHIC STORE';
  }, []);

  if (status === 'checking') return null;
  if (status === 'authenticated') return <Navigate to="/admin" replace />;
  if (setupRequired) return <Navigate to="/admin/setup" replace />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Veuillez saisir votre identifiant et mot de passe.');
      return;
    }
    setBusy(true);
    const err = await login(username, password);
    setBusy(false);
    if (err) {
      setError(err);
      setPassword('');
    } else {
      navigate('/admin');
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink-deep px-4 py-16">
      <div className="w-full max-w-md">
        <div className="text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center bg-gold font-serif text-2xl text-ink-deep">
            LC
          </span>
          <h1 className="heading-serif mt-6 text-3xl text-ivory">Espace administrateur</h1>
          <p className="mt-2 text-sm text-ivory/50">LA CHIC STORE — gestion de la boutique</p>
        </div>

        {created && (
          <p role="status" className="mt-8 border border-gold/40 bg-gold/10 px-4 py-3 text-xs font-semibold text-gold">
            Compte administrateur créé. Connectez-vous avec vos identifiants.
          </p>
        )}

        <form onSubmit={submit} className="mt-10 border border-ivory/10 bg-ink p-8 shadow-2xl" noValidate>
          <label className="block">
            <span className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-ivory/60">
              <User size={13} />
              Identifiant
            </span>
            <input
              type="text"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError('');
              }}
              autoComplete="username"
              className="w-full border border-ivory/15 bg-ink-deep px-4 py-3 text-sm text-ivory outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/25"
            />
          </label>

          <label className="mt-5 block">
            <span className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-ivory/60">
              <Lock size={13} />
              Mot de passe
            </span>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                autoComplete="current-password"
                className="w-full border border-ivory/15 bg-ink-deep px-4 py-3 pr-12 text-sm text-ivory outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/25"
                placeholder="••••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-ivory/50 transition hover:text-ivory"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          {error && (
            <p className="mt-5 flex items-center gap-2 bg-error/15 px-4 py-3 text-xs font-semibold text-error" role="alert">
              <ShieldAlert size={14} />
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="mt-7 w-full bg-gold py-3.5 font-display text-sm font-bold uppercase tracking-widest text-ink-deep transition hover:bg-gold-dark hover:text-ivory disabled:opacity-60"
          >
            {busy ? 'Connexion…' : 'Se connecter'}
          </button>

          <p className="mt-6 border-t border-ivory/10 pt-4 text-[11px] leading-relaxed text-ivory/40">
            Vérification faite sur le serveur. Après cinq tentatives échouées, l'accès est temporairement bloqué.
          </p>
        </form>

        <p className="mt-8 text-center">
          <Link to="/" className="text-[11px] font-semibold uppercase tracking-widest text-ivory/50 transition hover:text-gold">
            Retour à la boutique
          </Link>
        </p>
      </div>
    </main>
  );
}
