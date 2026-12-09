import { Navigate, Outlet, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { AdminNav } from './AdminNav';

export function AdminLayout() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) return <Navigate to="/admin/login" replace />;

  return (
    <div className="min-h-screen bg-ivory-dark">
      <AdminNav />
      <main className="container-lux py-8 md:py-12">
        <Outlet />
      </main>
      <footer className="border-t border-ink/10 py-6 text-center text-[11px] uppercase tracking-widest text-ink-muted">
        <Link to="/" className="transition hover:text-gold-dark">
          Retour à la boutique
        </Link>
        <span className="mx-2">·</span>
        Prototype local — données enregistrées dans ce navigateur uniquement
      </footer>
    </div>
  );
}
