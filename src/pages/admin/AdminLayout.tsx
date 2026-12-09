import { Navigate, Outlet, Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import { AdminNav } from './AdminNav';

export function AdminLayout() {
  const { status, setupRequired } = useAuth();
  const { saveError, dismissSaveError, saving, loadError } = useCatalog();

  if (status === 'checking') {
    return <div className="min-h-screen bg-ivory-dark" aria-busy="true" />;
  }
  if (setupRequired) return <Navigate to="/admin/setup" replace />;
  if (status !== 'authenticated') return <Navigate to="/admin/login" replace />;

  return (
    <div className="min-h-screen bg-ivory-dark">
      <AdminNav />
      {(saveError || loadError) && (
        <div role="alert" className="container-lux mt-4 flex items-start justify-between gap-4 border border-error/30 bg-error/10 px-4 py-3 text-sm font-semibold text-error">
          <span>{saveError ?? `Chargement impossible : ${loadError}`}</span>
          {saveError && (
            <button type="button" onClick={dismissSaveError} aria-label="Fermer le message" className="shrink-0 p-1">
              <X size={14} />
            </button>
          )}
        </div>
      )}
      <main className="container-lux py-8 md:py-12">
        <Outlet />
      </main>
      <footer className="border-t border-ink/10 py-6 text-center text-[11px] uppercase tracking-widest text-ink-muted">
        <Link to="/" className="transition hover:text-gold-dark">
          Retour à la boutique
        </Link>
        <span className="mx-2">·</span>
        {saving ? 'Enregistrement en cours…' : 'Données enregistrées en ligne et visibles par tous les visiteurs'}
      </footer>
    </div>
  );
}
