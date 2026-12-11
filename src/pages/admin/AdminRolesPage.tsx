import { useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

interface AdminRoleRow {
  user_id: string;
  email: string;
  role: 'owner' | 'store_admin';
  created_at: string;
}

type PendingAction = { type: 'grant'; email: string } | { type: 'revoke'; row: AdminRoleRow };

/**
 * Gestion des rôles administrateurs — réservée au OWNER.
 * La sécurité est appliquée par la base (fonctions SQL réservées au propriétaire) :
 * cet écran ne fait qu'appeler ces fonctions et afficher le résultat.
 */
export function AdminRolesPage() {
  const { isOwner } = useAuth();
  const [rows, setRows] = useState<AdminRoleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Accès — Admin LA CHIC STORE';
  }, []);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc('list_admin_roles');
    if (error) {
      setNotice({ ok: false, text: `Impossible de charger les accès : ${error.message}` });
    } else {
      setRows((data ?? []) as AdminRoleRow[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isOwner) void load();
  }, [isOwner]);

  if (!isOwner) {
    return (
      <div className="max-w-3xl">
        <h1 className="heading-serif text-3xl text-ink">Accès</h1>
        <p className="mt-4 border border-error/30 bg-error/10 px-4 py-3 text-sm font-semibold text-error" role="alert">
          Cette page est réservée au propriétaire de la boutique.
        </p>
      </div>
    );
  }

  const askGrant = (e: FormEvent) => {
    e.preventDefault();
    const clean = email.trim();
    if (!clean) {
      setNotice({ ok: false, text: 'Saisissez l’email d’un compte existant.' });
      return;
    }
    setNotice(null);
    setPending({ type: 'grant', email: clean });
  };

  const runPending = async () => {
    if (!pending) return;
    setBusy(true);
    setNotice(null);
    if (pending.type === 'grant') {
      const { error } = await supabase.rpc('grant_store_admin', { p_email: pending.email });
      if (error) setNotice({ ok: false, text: error.message });
      else {
        setNotice({ ok: true, text: 'Rôle STORE_ADMIN accordé.' });
        setEmail('');
        await load();
      }
    } else {
      const { error } = await supabase.rpc('revoke_store_admin', { p_user_id: pending.row.user_id });
      if (error) setNotice({ ok: false, text: error.message });
      else {
        setNotice({ ok: true, text: 'Rôle STORE_ADMIN retiré.' });
        await load();
      }
    }
    setBusy(false);
    setPending(null);
  };

  const confirmTitle = pending?.type === 'revoke' ? 'Retirer l’accès ?' : 'Accorder l’accès ?';
  const confirmMessage =
    pending?.type === 'revoke'
      ? `Le compte ${pending.row.email} ne pourra plus accéder à l’administration.`
      : `Le compte ${pending?.type === 'grant' ? pending.email : ''} pourra gérer toute la boutique (produits, commandes, réglages), sans gérer les accès.`;

  return (
    <div className="max-w-3xl">
      <h1 className="heading-serif text-3xl text-ink">Accès</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Comptes autorisés à gérer la boutique. Seul le propriétaire gère les accès.
      </p>

      {notice && (
        <p
          className={`mt-6 border px-4 py-3 text-sm font-semibold ${
            notice.ok ? 'border-success/30 bg-success/10 text-success' : 'border-error/30 bg-error/10 text-error'
          }`}
          role={notice.ok ? 'status' : 'alert'}
        >
          {notice.text}
        </p>
      )}

      <form onSubmit={askGrant} className="mt-8 flex flex-col gap-3 border border-ink/10 bg-white p-6 sm:flex-row sm:items-end">
        <label className="flex-1">
          <span className="mb-2 block text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
            Email d’un compte existant
          </span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-ink/15 bg-ivory px-4 py-3 text-sm text-ink outline-none focus:border-gold"
            placeholder="vous@exemple.com"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="flex items-center justify-center gap-2 bg-ink px-5 py-3 text-[12px] font-semibold uppercase tracking-widest text-ivory transition hover:bg-ink-soft disabled:opacity-50"
        >
          <UserPlus size={15} />
          Ajouter comme STORE_ADMIN
        </button>
      </form>

      <div className="mt-8 border border-ink/10 bg-white">
        {loading ? (
          <p className="p-6 text-sm text-ink-muted">Chargement…</p>
        ) : rows.length === 0 ? (
          <p className="p-6 text-sm text-ink-muted">Aucun accès enregistré.</p>
        ) : (
          <ul className="divide-y divide-ink/10">
            {rows.map((row) => (
              <li key={row.user_id} className="flex items-center justify-between gap-4 px-6 py-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{row.email}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
                    {row.role === 'owner' && <ShieldCheck size={13} className="text-gold-dark" />}
                    {row.role === 'owner' ? 'OWNER — propriétaire (protégé)' : 'STORE_ADMIN'}
                  </p>
                </div>
                {row.role === 'store_admin' && (
                  <button
                    onClick={() => setPending({ type: 'revoke', row })}
                    disabled={busy}
                    aria-label={`Retirer l’accès de ${row.email}`}
                    className="flex h-9 w-9 items-center justify-center text-ink-muted transition hover:bg-error/10 hover:text-error disabled:opacity-50"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={pending !== null}
        title={confirmTitle}
        message={confirmMessage}
        confirmLabel={pending?.type === 'revoke' ? 'Retirer' : 'Accorder'}
        danger={pending?.type === 'revoke'}
        onConfirm={() => void runPending()}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
