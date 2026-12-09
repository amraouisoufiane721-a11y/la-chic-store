import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  Package,
  PackageX,
  Plus,
  Tags,
} from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { formatPrice } from '../../lib/format';

export function AdminDashboardPage() {
  const { products, categories, activity } = useCatalog();

  useEffect(() => {
    document.title = 'Tableau de bord — Admin LA CHIC STORE';
  }, []);

  const published = products.filter((p) => p.published);
  const inStock = products.filter((p) => p.stock > 0);
  const outOfStock = products.filter((p) => p.stock === 0);
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 5);

  const stats = [
    {
      label: 'Total produits',
      value: products.length,
      icon: Package,
      hint: `${published.length} publié${published.length > 1 ? 's' : ''}`,
      to: '/admin/produits',
    },
    { label: 'Catégories', value: categories.length, icon: Tags, hint: 'collections actives', to: '/admin/categories' },
    {
      label: 'En stock',
      value: inStock.length,
      icon: CheckCircle2,
      hint: `${lowStock.length} stock faible`,
      to: '/admin/produits',
    },
    {
      label: 'Épuisés',
      value: outOfStock.length,
      icon: PackageX,
      hint: outOfStock.length > 0 ? 'à réapprovisionner' : 'rien à signaler',
      to: '/admin/produits',
    },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="heading-serif text-3xl text-ink">Tableau de bord</h1>
          <p className="mt-1 text-sm text-ink-muted">Vue d'ensemble de votre boutique.</p>
        </div>
        <Link
          to="/admin/produits/nouveau"
          className="flex items-center gap-2 bg-ink px-5 py-3 text-[12px] font-semibold uppercase tracking-widest text-ivory transition hover:bg-ink-soft"
        >
          <Plus size={15} />
          Nouveau produit
        </Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, hint, to }) => (
          <Link
            key={label}
            to={to}
            className="group flex flex-col gap-3 border border-ink/10 bg-white p-6 transition hover:border-gold"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-ink-muted">{label}</span>
              <Icon size={18} className="text-gold-dark" />
            </div>
            <span className="font-display text-4xl font-black text-ink">{value}</span>
            <span className="flex items-center gap-1 text-xs text-ink-muted">
              {hint}
              <ArrowRight size={12} className="transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>

      {lowStock.length > 0 && (
        <div className="mt-6 flex items-start gap-3 border border-warning/40 bg-warning/10 p-5">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-warning" />
          <p className="text-sm text-ink">
            <strong>Stock faible :</strong>{' '}
            {lowStock.map((p) => `${p.name} (${p.stock})`).join(', ')} — pensez à réapprovisionner.
          </p>
        </div>
      )}

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {/* Recent activity */}
        <div className="border border-ink/10 bg-white p-6">
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-ink">
            Dernières modifications
          </h2>
          {activity.length === 0 ? (
            <p className="mt-4 text-sm text-ink-muted">Aucune activité enregistrée pour le moment.</p>
          ) : (
            <ul className="mt-5 divide-y divide-ink/8">
              {activity.slice(0, 6).map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-4 py-3">
                  <span className="text-sm text-ink">{entry.label}</span>
                  <span className="shrink-0 text-xs text-ink-muted">
                    {new Date(entry.timestamp).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Data notice */}
        <div className="border border-gold/40 bg-gold/5 p-6">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-widest text-ink">
            <Database size={16} className="text-gold-dark" />
            Où sont stockées vos données ?
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-ink-muted">
            Vos produits, catégories et réglages sont enregistrés <strong>dans ce navigateur</strong>{' '}
            (localStorage / IndexedDB). Ils n'apparaissent que sur cet appareil : les modifications
            ne sont pas visibles par d'autres visiteurs ou d'autres appareils.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Effectuez régulièrement une <strong>sauvegarde JSON</strong> depuis la page Réglages pour
            protéger votre catalogue et le transférer si besoin.
          </p>
          <Link
            to="/admin/reglages"
            className="mt-5 inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-widest text-gold-dark underline underline-offset-4"
          >
            Ouvrir les réglages
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {/* Stock value summary */}
      <div className="mt-6 border border-ink/10 bg-white p-6">
        <h2 className="font-display text-sm font-bold uppercase tracking-widest text-ink">
          Valeur estimée du stock
        </h2>
        <p className="mt-3 font-display text-3xl font-black text-ink">
          {formatPrice(
            products.reduce((sum, p) => {
              const price = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
              return sum + price * p.stock;
            }, 0)
          )}
        </p>
        <p className="mt-1 text-xs text-ink-muted">
          Basée sur les quantités en stock et prix (après remise) des produits de démonstration.
        </p>
      </div>
    </div>
  );
}
