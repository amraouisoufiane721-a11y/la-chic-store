import { ShoppingBag } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import type { Product } from '../../lib/types';
import { discountPercent, effectivePrice, formatPrice } from '../../lib/format';
import { useCatalog } from '../../context/CatalogContext';
import { Img } from './Img';

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const reduce = useReducedMotion();
  const { getCategory } = useCatalog();
  const category = getCategory(product.categoryId);
  const price = effectivePrice(product.price, product.discountPrice);
  const discount = discountPercent(product.price, product.discountPrice);
  const inStock = product.stock > 0;

  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ duration: 0.55, delay: Math.min(index * 0.06, 0.3), ease: [0.22, 1, 0.36, 1] }}
      className="group relative"
    >
      <Link
        to={`/produit/${product.slug}`}
        className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
        aria-label={`${product.name} — ${formatPrice(price)}`}
      >
        <div className="relative aspect-[3/4] overflow-hidden bg-beige-light">
          <Img
            src={product.images[0]}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
          {product.images[1] && (
            <Img
              src={product.images[1]}
              alt=""
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}

          {/* Badges */}
          <div className="absolute left-3 top-3 flex flex-col gap-2">
            {discount && (
              <span className="bg-error px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-ivory">
                -{discount}%
              </span>
            )}
            {product.newArrival && (
              <span className="bg-ivory px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-ink">
                Nouveau
              </span>
            )}
          </div>
          {!inStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-ivory/70">
              <span className="bg-ink px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-ivory">
                Épuisé
              </span>
            </div>
          )}

          {/* Quick add hint */}
          <div className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-center gap-2 bg-ink-deep/90 py-3 text-[11px] font-semibold uppercase tracking-widest text-ivory opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <ShoppingBag size={14} />
            Voir le produit
          </div>
        </div>

        <div className="pt-4">
          {category && (
            <p className="text-[10px] font-semibold uppercase tracking-widest text-gold-dark">
              {category.name}
            </p>
          )}
          <h3 className="mt-1 font-display text-base font-semibold text-ink transition-colors group-hover:text-gold-dark">
            {product.name}
          </h3>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display text-lg font-bold text-ink">{formatPrice(price)}</span>
            {discount && (
              <span className="text-sm text-ink-muted line-through">
                {formatPrice(product.price)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </motion.article>
  );
}
