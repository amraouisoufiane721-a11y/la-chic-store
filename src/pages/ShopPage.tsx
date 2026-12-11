import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useCatalog } from '../context/CatalogContext';
import { CatalogStatus } from '../components/ui/CatalogStatus';
import { ProductCard } from '../components/ui/ProductCard';
import { effectivePrice } from '../lib/format';
type SortKey = 'newest' | 'price-asc' | 'price-desc' | 'name';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'newest', label: 'Nouveautés' },
  { value: 'price-asc', label: 'Prix croissant' },
  { value: 'price-desc', label: 'Prix décroissant' },
  { value: 'name', label: 'Nom A-Z' },
];

export function ShopPage() {
  const { products, categories, isSeeding, catalogError } = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('newest');
  const [inStockOnly, setInStockOnly] = useState(false);
  const activeSlug = searchParams.get('categorie');

  const activeCategory = categories.find((c) => c.slug === activeSlug) ?? null;

  useEffect(() => {
    document.title = 'Boutique — LA CHIC STORE';
  }, []);

  const filtered = useMemo(() => {
    let list = products.filter((p) => p.published);
    if (activeCategory) list = list.filter((p) => p.categoryId === activeCategory.id);
    if (inStockOnly) list = list.filter((p) => p.stock > 0);
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.colors.some((c) => c.toLowerCase().includes(q))
      );
    }
    const sorted = [...list];
    switch (sort) {
      case 'price-asc':
        sorted.sort((a, b) => effectivePrice(a.price, a.discountPrice) - effectivePrice(b.price, b.discountPrice));
        break;
      case 'price-desc':
        sorted.sort((a, b) => effectivePrice(b.price, b.discountPrice) - effectivePrice(a.price, a.discountPrice));
        break;
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
        break;
      default:
        sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return sorted;
  }, [products, activeCategory, inStockOnly, query, sort]);

  const selectCategory = (slug: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (slug) next.set('categorie', slug);
    else next.delete('categorie');
    setSearchParams(next, { replace: true });
  };

  return (
    <main className="bg-ivory">
      {/* Page header */}
      <section className="border-b border-ink/8 bg-ivory-dark py-14 md:py-20">
        <div className="container-lux">
          <p className="text-[11px] font-semibold uppercase tracking-ultra text-gold-dark">
            {activeCategory ? 'Collection' : 'Toute la collection'}
          </p>
          <h1 className="heading-serif mt-3 text-4xl text-ink md:text-6xl">
            {activeCategory ? activeCategory.name : 'La Boutique'}
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink-muted">
            {filtered.length} {filtered.length > 1 ? 'pièces disponibles' : 'pièce disponible'}
            {activeCategory ? ' dans cette collection' : ' — streetwear et mode masculine premium'}.
          </p>
        </div>
      </section>

      {/* Toolbar */}
      <section className="sticky top-16 z-30 border-b border-ink/8 bg-ivory/95 backdrop-blur-md md:top-20">
        <div className="container-lux flex flex-wrap items-center gap-3 py-4">
          <div className="relative min-w-0 flex-1 sm:max-w-xs">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un produit..."
              aria-label="Rechercher un produit"
              className="w-full border border-ink/15 bg-white py-2.5 pl-10 pr-9 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                aria-label="Effacer la recherche"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <FilterChip active={!activeCategory} onClick={() => selectCategory(null)}>
              Tout
            </FilterChip>
            {categories.map((cat) => (
              <FilterChip
                key={cat.id}
                active={activeCategory?.id === cat.id}
                onClick={() => selectCategory(cat.slug)}
              >
                {cat.name}
              </FilterChip>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="h-4 w-4 accent-gold-dark"
              />
              En stock
            </label>
            <div className="relative">
              <SlidersHorizontal size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                aria-label="Trier les produits"
                className="appearance-none border border-ink/15 bg-white py-2.5 pl-9 pr-4 text-xs font-semibold outline-none transition focus:border-gold"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Grid */}
      <section className="py-12 md:py-16">
        <div className="container-lux">
          <CatalogStatus />
          {filtered.length === 0 && !isSeeding && !catalogError ? (
            <div className="flex flex-col items-center gap-4 py-24 text-center">
              <Search size={36} className="text-beige-dark" />
              <p className="heading-serif text-2xl text-ink">Aucun produit trouvé</p>
              <p className="max-w-sm text-sm text-ink-muted">
                Essayez une autre recherche ou explorez une autre collection.
              </p>
              <button
                onClick={() => {
                  setQuery('');
                  setInStockOnly(false);
                  selectCategory(null);
                }}
                className="mt-2 text-[12px] font-semibold uppercase tracking-widest text-gold-dark underline underline-offset-4"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {filtered.map((product, i) => (
                <ProductCard key={product.id} product={product} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 whitespace-nowrap border px-4 py-2 text-[11px] font-semibold uppercase tracking-widest transition ${
        active
          ? 'border-ink bg-ink text-ivory'
          : 'border-ink/15 bg-white text-ink-muted hover:border-ink hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
}
