import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Eye, EyeOff, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ImageThumb } from '../../components/admin/ImageThumb';
import { formatPrice } from '../../lib/format';
import { effectivePrice } from '../../lib/format';
import type { Product } from '../../lib/types';

export function AdminProductsPage() {
  const { products, categories, deleteProduct, duplicateProduct, updateProduct } = useCatalog();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Affiche le message seulement après confirmation de la base.
  const run = async (op: Promise<{ ok: boolean; error?: string }>, success: string) => {
    const result = await op;
    setNotice(result.ok ? { ok: true, text: success } : { ok: false, text: result.error ?? 'Opération impossible.' });
  };

  useEffect(() => {
    document.title = 'Produits — Admin LA CHIC STORE';
  }, []);

  const filtered = products.filter((p) => {
    if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
    if (query.trim() && !p.name.toLowerCase().includes(query.trim().toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      {notice && (
        <p
          className={`mb-6 border px-4 py-3 text-sm font-semibold ${notice.ok ? 'border-success/30 bg-success/10 text-success' : 'border-error/30 bg-error/10 text-error'}`}
          role={notice.ok ? 'status' : 'alert'}
        >
          {notice.text}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="heading-serif text-3xl text-ink">Produits</h1>
          <p className="mt-1 text-sm text-ink-muted">{products.length} produits au total.</p>
        </div>
        <Link
          to="/admin/produits/nouveau"
          className="flex items-center gap-2 bg-ink px-5 py-3 text-[12px] font-semibold uppercase tracking-widest text-ivory transition hover:bg-ink-soft"
        >
          <Plus size={15} />
          Nouveau produit
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher..."
            aria-label="Rechercher un produit"
            className="w-full border border-ink/15 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-gold"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filtrer par catégorie"
          className="border border-ink/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-gold"
        >
          <option value="all">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 border border-dashed border-ink/20 p-14 text-center">
          <p className="heading-serif text-xl text-ink">Aucun produit</p>
          <p className="mt-2 text-sm text-ink-muted">
            Ajoutez votre premier produit ou modifiez vos filtres.
          </p>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto border border-ink/10 bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-[11px] uppercase tracking-widest text-ink-muted">
                <th className="px-5 py-4 font-semibold">Produit</th>
                <th className="px-5 py-4 font-semibold">Catégorie</th>
                <th className="px-5 py-4 font-semibold">Prix</th>
                <th className="px-5 py-4 font-semibold">Stock</th>
                <th className="px-5 py-4 font-semibold">Statut</th>
                <th className="px-5 py-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {filtered.map((p) => {
                const cat = categories.find((c) => c.id === p.categoryId);
                return (
                  <tr key={p.id} className="transition hover:bg-ivory/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-11 shrink-0 overflow-hidden bg-beige-light">
                          <ImageThumb src={p.images[0]} alt={p.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{p.name}</p>
                          <p className="mt-0.5 flex flex-wrap gap-1.5 text-[10px] uppercase tracking-widest text-ink-muted">
                            {p.featured && <span className="text-gold-dark">★ Vedette</span>}
                            {p.newArrival && <span className="text-success">Nouveau</span>}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-ink-muted">{cat?.name ?? '—'}</td>
                    <td className="px-5 py-3.5">
                      <span className="font-semibold text-ink">{formatPrice(effectivePrice(p.price, p.discountPrice))}</span>
                      {p.discountPrice && p.discountPrice < p.price && (
                        <span className="ml-1.5 text-xs text-ink-muted line-through">{formatPrice(p.price)}</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={p.stock === 0 ? 'font-semibold text-error' : p.stock <= 5 ? 'font-semibold text-warning' : 'text-ink'}>
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        onClick={() => run(updateProduct(p.id, { published: !p.published }), 'Visibilité mise à jour.')}
                        className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest transition ${
                          p.published ? 'text-success' : 'text-ink-muted'
                        }`}
                        aria-label={p.published ? 'Dépublier' : 'Publier'}
                      >
                        {p.published ? <Eye size={14} /> : <EyeOff size={14} />}
                        {p.published ? 'Publié' : 'Brouillon'}
                      </button>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/admin/produits/${p.id}/edit`}
                          aria-label={`Modifier ${p.name}`}
                          className="flex h-9 w-9 items-center justify-center text-ink-muted transition hover:bg-beige-light hover:text-ink"
                        >
                          <Pencil size={15} />
                        </Link>
                        <button
                          onClick={() => run(duplicateProduct(p.id), 'Produit dupliqué.')}
                          aria-label={`Dupliquer ${p.name}`}
                          className="flex h-9 w-9 items-center justify-center text-ink-muted transition hover:bg-beige-light hover:text-ink"
                        >
                          <Copy size={15} />
                        </button>
                        <button
                          onClick={() => setToDelete(p)}
                          aria-label={`Supprimer ${p.name}`}
                          className="flex h-9 w-9 items-center justify-center text-ink-muted transition hover:bg-error/10 hover:text-error"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer ce produit ?"
        message={`« ${toDelete?.name} » sera définitivement supprimé de la boutique. Cette action est irréversible.`}
        confirmLabel="Supprimer"
        danger
        onConfirm={() => {
          if (toDelete) run(deleteProduct(toDelete.id), 'Produit supprimé.');
          setToDelete(null);
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
