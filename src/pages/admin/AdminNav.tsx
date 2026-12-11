import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ExternalLink, LogOut, LayoutDashboard, Package, Tags, Settings, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';

const LINKS = [
  { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/admin/produits', label: 'Produits', icon: Package },
  { to: '/admin/categories', label: 'Catégories', icon: Tags },
  { to: '/admin/reglages', label: 'Réglages', icon: Settings },
];

export function AdminNav() {
  const { logout, isOwner } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-ink-deep text-ivory">
      <div className="container-lux flex h-16 items-center justify-between gap-4">
        <Link to="/admin" className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center bg-gold font-serif text-xs text-ink-deep">
            LC
          </span>
          <div className="leading-tight">
            <p className="font-display text-sm font-bold uppercase tracking-widest">Administration</p>
            <p className="text-[10px] uppercase tracking-widest text-ivory/50">{settings.storeName}</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navigation admin">
          {[
            ...LINKS,
            ...(isOwner ? [{ to: '/admin/roles', label: 'Accès', icon: ShieldCheck, end: false }] : []),
          ].map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-2 text-[12px] font-semibold uppercase tracking-widest transition ${
                  isActive ? 'bg-ivory/10 text-gold' : 'text-ivory/60 hover:text-ivory'
                }`
              }
            >
              <Icon size={15} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="hidden items-center gap-2 border border-ivory/20 px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-ivory/70 transition hover:border-gold hover:text-gold sm:flex"
          >
            <ExternalLink size={13} />
            Voir le site
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-ivory/10 px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-ivory transition hover:bg-error hover:text-ivory"
          >
            <LogOut size={14} />
            Déconnexion
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      <nav className="flex overflow-x-auto border-t border-ivory/10 md:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Navigation admin mobile">
        {LINKS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex shrink-0 items-center gap-2 px-5 py-3 text-[11px] font-semibold uppercase tracking-widest transition ${
                isActive ? 'border-b-2 border-gold text-gold' : 'text-ivory/60'
              }`
            }
          >
            <Icon size={14} />
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
