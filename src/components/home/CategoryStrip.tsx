import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { SectionHeader, Reveal } from '../ui/Section';
import { Img } from '../ui/Img';

export function CategoryStrip() {
  const { categories, productsByCategory } = useCatalog();

  return (
    <section className="bg-ivory py-20 md:py-28">
      <div className="container-lux">
        <SectionHeader
          eyebrow="Collections"
          title="Trouvez votre style"
          action={
            <Link
              to="/boutique"
              className="group flex items-center gap-2 text-[12px] font-semibold uppercase tracking-widest text-ink transition hover:text-gold-dark"
            >
              Tout voir
              <ArrowUpRight size={16} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {categories.slice(0, 7).map((cat, i) => {
            const count = productsByCategory(cat.id).filter((p) => p.published).length;
            return (
              <Reveal key={cat.id} delay={i * 0.05}>
                <Link
                  to={`/boutique?categorie=${cat.slug}`}
                  className="group relative block aspect-[4/5] overflow-hidden bg-beige-light"
                >
                  {cat.image && (
                    <Img
                      src={cat.image}
                      alt={cat.name}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-deep/80 via-ink-deep/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4 md:p-5">
                    <div>
                      <h3 className="font-display text-sm font-bold uppercase tracking-widest text-ivory md:text-base">
                        {cat.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-ivory/60">
                        {count} {count > 1 ? 'pièces' : 'pièce'}
                      </p>
                    </div>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ivory/15 text-ivory backdrop-blur-sm transition-all duration-300 group-hover:bg-gold group-hover:text-ink-deep">
                      <ArrowUpRight size={15} />
                    </span>
                  </div>
                </Link>
              </Reveal>
            );
          })}
          <Reveal delay={0.35} className="col-span-2 sm:col-span-1">
            <Link
              to="/boutique"
              className="group flex aspect-[4/5] flex-col items-center justify-center gap-3 bg-ink text-ivory transition hover:bg-ink-soft"
            >
              <span className="heading-serif text-2xl text-gold">Toute</span>
              <span className="heading-serif text-2xl">la boutique</span>
              <ArrowUpRight size={22} className="mt-2 text-gold transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
