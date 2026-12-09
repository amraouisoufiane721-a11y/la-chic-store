import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { KeyRound, Lock, ShieldAlert, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiPost, errorMessage } from '../../lib/api';

const USERNAME = /^[a-zA-Z0-9_.-]{3,32}$/;

/** Configuration initiale : active une seule fois, tant qu'aucun compte n'existe. */
export function AdminSetupPage() {
  const { status, setupRequired, refresh } = useAuth();
  const navigate = useNavigate();
  const [setupSecret, setSetupSecret] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Configuration initiale — Admin LA CHIC STORE';
  }, []);

  if (status === 'checking') return null;
  if (status === 'authenticated') return <Navigate to="/admin" replace />;

  if (!setupRequired) {
    return (
      <Shell>
        <div className="border border-ivory/10 bg-ink p-8 text-center shadow-2xl">
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-ivory">Configuration terminée</h2>
          <p className="mt-4 text-sm leading-relaxed text-ivory/60">
            Le compte administrateur existe déjà. Cette page n'est plus disponible.
          </p>
          <Link to="/admin/login" className="mt-6 inline-block bg-gold px-6 py-3 font-display text-xs font-bold uppercase tracking-widest text-ink-deep">
            Aller à la connexion
          </Link>
        </div>
      </Shell>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setupSecret) return setError('Saisissez le code de configuration défini dans Vercel.');
    if (!USERNAME.test(username.trim())) return setError('Identifiant : 3 à 32 caractères (lettres, chiffres, _ . -).');
    if (password.length < 12) return setError('Mot de passe : au moins 12 caractères.');
    if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) return setError('Mot de passe : mélangez lettres et chiffres.');
    if (password.toLowerCase().includes(username.trim().toLowerCase())) return setError('Le mot de passe ne doit pas contenir l\'identifiant.');
    if (password !== confirm) return setError('Les deux mots de passe ne correspondent pas.');

    setBusy(true);
    setError('');
    try {
      await apiPost('/api/setup', { setupSecret, username: username.trim(), password });
      await refresh();
      navigate('/admin/login', { replace: true, state: { created: true } });
    } catch (err) {
      setError(errorMessage(err));
      setSetupSecret('');
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell>
      <form onSubmit={submit} className="border border-ivory/10 bg-ink p-8 shadow-2xl" noValidate>
        <h2 className="font-display text-sm font-bold uppercase tracking-widest text-ivory">Créer le compte administrateur</h2>
        <p className="mt-3 text-xs leading-relaxed text-ivory/50">
          Cette étape se fait une seule fois. Une fois le compte créé, cette page ne sera plus accessible.
        </p>

        <Field icon={<KeyRound size={13} />} label="Code de configuration" type="password" value={setupSecret} onChange={setSetupSecret} autoComplete="off" />
        <Field icon={<User size={13} />} label="Identifiant" value={username} onChange={setUsername} autoComplete="username" />
        <Field icon={<Lock size={13} />} label="Mot de passe (12 caractères min.)" type="password" value={password} onChange={setPassword} autoComplete="new-password" />
        <Field icon={<Lock size={13} />} label="Confirmer le mot de passe" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" />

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
          {busy ? 'Création…' : 'Créer le compte'}
        </button>
      </form>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ink-deep px-4 py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center bg-gold font-serif text-2xl text-ink-deep">LC</span>
          <h1 className="heading-serif mt-6 text-3xl text-ivory">Configuration initiale</h1>
        </div>
        {children}
      </div>
    </main>
  );
}

function Field({
  icon, label, value, onChange, type = 'text', autoComplete,
}: {
  icon: React.ReactNode; label: string; value: string; onChange: (v: string) => void; type?: string; autoComplete?: string;
}) {
  return (
    <label className="mt-5 block">
      <span className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-ivory/60">
        {icon}
        {label}
      </span>
      <input
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-ivory/15 bg-ink-deep px-4 py-3 text-sm text-ivory outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/25"
      />
    </label>
  );
}
