import { useEffect, useMemo, useState } from 'react';
import { useParams, Navigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import { useSettings } from '../context/SettingsContext';
import { ProductCard } from '../components/ui/ProductCard';
import { Img } from '../components/ui/Img';
import { Button } from '../components/ui/Button';
import {
  buildOrderMessage,
  discountPercent,
  effectivePrice,
  formatPrice,
  openWhatsApp,
} from '../lib/format';

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const { getProduct, getCategory, relatedProducts } = useCatalog();
  const { addItem } = useCart();
  const { settings } = useSettings();

  const product = slug ? getProduct(slug) : undefined;
  const category = product ? getCategory(product.categoryId) : undefined;
  const related = useMemo(() => (product ? relatedProducts(product, 4) : []), [product, relatedProducts]);

  const [imageIndex, setImageIndex] = useState(0);
  const [size, setSize] = useState<string>('');
  const [color, setColor] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    setImageIndex(0);
    setQty(1);
    setError('');
    if (product) {
      setSize(product.sizes.length === 1 ? product.sizes[0] : '');
      setColor(product.colors.length === 1 ? product.colors[0] : '');
      document.title = `${product.name} — LA CHIC STORE`;
    }
    window.scrollTo({ top: 0 });
  }, [product]);

  if (!product || !product.published) {
    return <Navigate to="/boutique" replace />;
  }

  const price = effectivePrice(product.price, product.discountPrice);
  const discount = discountPercent(product.price, product.discountPrice);
  const inStock = product.stock > 0;

  const requireVariant = () => {
    if (product.sizes.length > 1 && !size) {
      setError('Veuillez choisir une taille.');
      return false;
    }
    if (product.colors.length > 1 && !color) {
      setError('Veuillez choisir une couleur.');
      return false;
    }
    setError('');
    return true;
  };

  const addToCart = () => {
    if (!requireVariant()) return;
    addItem({
      productId: product.id,
      name: product.name,
      price,
      image: product.images[0] ?? null,
      size: size || product.sizes[0] || '',
      color: color || product.colors[0] || '',
      quantity: qty,
    });
  };

  const buyNowWhatsApp = () => {
    if (!requireVariant()) return;
    const message = buildOrderMessage(
      [
        {
          productId: product.id,
          name: product.name,
          price,
          image: product.images[0] ?? null,
          size: size || product.sizes[0] || '',
          color: color || product.colors[0] || '',
          quantity: qty,
        },
      ],
      { name: '(à compléter)', phone: '(à compléter)', city: '(à compléter)', address: '(à compléter)' },
      settings.storeName
    );
    openWhatsApp(settings.whatsappNumber, message);
  };

  return (
    <main className="bg-ivory pb-20">
      {/* Breadcrumb */}
      <div className="border-b border-ink/8 bg-ivory-dark">
        <div className="container-lux flex items-center gap-2 py-4 text-[11px] font-semibold uppercase tracking-widest text-ink-muted">
          <Link to="/boutique" className="flex items-center gap-1.5 transition hover:text-ink">
            <ArrowLeft size={13} />
            Boutique
          </Link>
          {category && (
            <>
              <span>/</span>
              <Link to={`/boutique?categorie=${category.slug}`} className="transition hover:text-ink">
                {category.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="truncate text-ink">{product.name}</span>
        </div>
      </div>

      <section className="container-lux grid gap-10 py-10 lg:grid-cols-2 lg:gap-16 lg:py-14">
        {/* Gallery */}
        <div>
          <div className="relative aspect-[3/4] overflow-hidden bg-beige-light">
            <Img src={product.images[imageIndex]} alt={product.name} className="h-full w-full object-cover" loading="eager" />
            {discount && (
              <span className="absolute left-4 top-4 bg-error px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-ivory">
                -{discount}%
              </span>
            )}
            {product.images.length > 1 && (
              <>
                <button
                  onClick={() => setImageIndex((imageIndex - 1 + product.images.length) % product.images.length)}
                  aria-label="Image précédente"
                  className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/85 text-ink opacity-80 shadow transition hover:bg-ivory hover:opacity-100"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  onClick={() => setImageIndex((imageIndex + 1) % product.images.length)}
                  aria-label="Image suivante"
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-ivory/85 text-ink opacity-80 shadow transition hover:bg-ivory hover:opacity-100"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-3">
              {product.images.map((img, i) => (
                <button
                  key={img + i}
                  onClick={() => setImageIndex(i)}
                  aria-label={`Voir l'image ${i + 1}`}
                  className={`aspect-square overflow-hidden border-2 transition ${
                    i === imageIndex ? 'border-gold' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <Img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {category && (
            <p className="text-[11px] font-semibold uppercase tracking-ultra text-gold-dark">
              {category.name}
            </p>
          )}
          <h1 className="heading-serif mt-2 text-3xl leading-tight text-ink md:text-5xl">
            {product.name}
          </h1>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="font-display text-3xl font-black text-ink">{formatPrice(price)}</span>
            {discount && (
              <span className="text-lg text-ink-muted line-through">{formatPrice(product.price)}</span>
            )}
          </div>

          <p className="mt-6 text-sm leading-relaxed text-ink-muted md:text-base">
            {product.description}
          </p>

          {/* Stock */}
          <div className="mt-6 flex items-center gap-2.5">
            <Package size={16} className={inStock ? 'text-success' : 'text-error'} />
            {inStock ? (
              <span className="text-sm font-medium text-success">
                En stock — {product.stock} {product.stock > 1 ? 'pièces' : 'pièce'} disponible
                {product.stock > 1 ? 's' : ''}
              </span>
            ) : (
              <span className="text-sm font-medium text-error">Actuellement épuisé</span>
            )}
          </div>

          {/* Sizes */}
          {product.sizes.length > 0 && (
            <div className="mt-8">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-ink">
                Taille {product.sizes.length > 1 && <span className="text-error">*</span>}
              </p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setSize(s);
                      setError('');
                    }}
                    className={`min-w-12 border px-4 py-2.5 text-sm font-semibold transition ${
                      size === s
                        ? 'border-ink bg-ink text-ivory'
                        : 'border-ink/20 bg-white text-ink hover:border-ink'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Colors */}
          {product.colors.length > 0 && (
            <div className="mt-6">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-ink">
                Couleur {product.colors.length > 1 && <span className="text-error">*</span>}
              </p>
              <div className="flex flex-wrap gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setColor(c);
                      setError('');
                    }}
                    className={`flex items-center gap-2 border px-4 py-2.5 text-sm font-medium transition ${
                      color === c
                        ? 'border-ink bg-ink text-ivory'
                        : 'border-ink/20 bg-white text-ink hover:border-ink'
                    }`}
                  >
                    {color === c && <Check size={13} />}
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity + actions */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <div className="flex items-center border border-ink/20 bg-white">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Diminuer la quantité"
                className="flex h-12 w-12 items-center justify-center text-ink transition hover:bg-ink/5"
              >
                <Minus size={15} />
              </button>
              <span className="w-10 text-center font-display text-base font-bold">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(99, q + 1))}
                aria-label="Augmenter la quantité"
                className="flex h-12 w-12 items-center justify-center text-ink transition hover:bg-ink/5"
              >
                <Plus size={15} />
              </button>
            </div>
            <Button
              variant="dark"
              size="lg"
              className="flex-1 min-w-48"
              onClick={addToCart}
              disabled={!inStock}
            >
              <ShoppingBag size={16} />
              {inStock ? 'Ajouter au panier' : 'Indisponible'}
            </Button>
          </div>
          <Button
            variant="primary"
            size="lg"
            className="mt-3 w-full !bg-success hover:!bg-success/90"
            onClick={buyNowWhatsApp}
          >
            <MessageCircle size={16} />
            Acheter via WhatsApp
          </Button>
          {error && (
            <p className="mt-3 text-xs font-semibold text-error" role="alert">
              {error}
            </p>
          )}

          {/* Reassurance */}
          <div className="mt-8 grid grid-cols-1 gap-3 border-t border-ink/10 pt-6 sm:grid-cols-3">
            {[
              { icon: Truck, text: 'Livraison tout le Maroc' },
              { icon: ShieldCheck, text: 'Paiement à la livraison' },
              { icon: Package, text: 'Qualité vérifiée en boutique' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-2.5 text-xs font-medium text-ink-muted">
                <Icon size={15} className="shrink-0 text-gold-dark" />
                {text}
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section className="bg-ivory-dark py-16 md:py-20">
          <div className="container-lux">
            <div className="mb-10 flex items-end justify-between">
              <h2 className="heading-serif text-2xl text-ink md:text-4xl">Vous aimerez aussi</h2>
              <Link
                to="/boutique"
                className="text-[12px] font-semibold uppercase tracking-widest text-gold-dark underline underline-offset-4"
              >
                Tout voir
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:gap-6">
              {related.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
