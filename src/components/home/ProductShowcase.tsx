import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { ProductCard } from '../ui/ProductCard';
import { SectionHeader } from '../ui/Section';

export function ProductShowcase({
  eyebrow,
  title,
  filter,
  limit = 4,
  dark = false,
}: {
  eyebrow: string;
  title: string;
  filter: (p: { featured: boolean; newArrival: boolean; published: boolean }) => boolean;
  limit?: number;
  dark?: boolean;
}) {
  const { products } = useCatalog();
  const items = products.filter((p) => p.published && filter(p)).slice(0, limit);

  if (items.length === 0) return null;

  return (
    <section className={dark ? 'bg-ink-deep py-20 md:py-28' : 'bg-ivory-dark py-20 md:py-28'}>
      <div className="container-lux">
        <SectionHeader
          eyebrow={eyebrow}
          title={title}
          dark={dark}
          action={
            <Link
              to="/boutique"
              className={`group flex items-center gap-2 text-[12px] font-semibold uppercase tracking-widest transition hover:text-gold-dark ${
                dark ? 'text-ivory' : 'text-ink'
              }`}
            >
              Voir tout
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:gap-6">
          {items.map((product, i) => (
            <ProductCard key={product.id} product={product} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
