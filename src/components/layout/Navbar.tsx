import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Instagram, Facebook, Menu, Phone, ShoppingBag, X } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useCart } from '../../context/CartContext';
import { simpleWhatsAppLink } from '../../lib/format';

const NAV_LINKS = [
  { to: '/', label: 'Accueil' },
  { to: '/boutique', label: 'Boutique' },
  { to: '/a-propos', label: 'À propos' },
  { to: '/contact', label: 'Contact' },
];

export function AnnouncementBar() {
  const { settings } = useSettings();
  return (
    <div className="relative overflow-hidden bg-ink-deep py-2 text-ivory">
      <div className="flex whitespace-nowrap">
        <div className="animate-marquee flex shrink-0">
          {[0, 1].map((copy) => (
            <span
              key={copy}
              className="flex items-center gap-16 px-8 text-[11px] font-medium uppercase tracking-widest2"
            >
              <span>{settings.announcementText}</span>
              <span className="text-gold">★</span>
              <span>{settings.deliveryInfo}</span>
              <span className="text-gold">★</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { settings } = useSettings();
  const { count, openCart } = useCart();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-ivory/95 shadow-[0_1px_0_0_rgba(26,26,28,0.08)] backdrop-blur-md' : 'bg-ivory'
      }`}
    >
      <div className="container-lux flex h-16 items-center justify-between gap-4 md:h-20">
        <Link to="/" className="flex items-center gap-3" aria-label="LA CHIC STORE — Accueil">
          <span className="flex h-10 w-10 items-center justify-center bg-ink-deep font-serif text-sm text-gold">
            LC
          </span>
          <span className="hidden flex-col leading-tight sm:flex">
            <span className="font-display text-sm font-black uppercase tracking-[0.18em] text-ink">
              {settings.storeName}
            </span>
            <span className="text-[10px] uppercase tracking-widest2 text-ink-muted">
              Béni Mellal
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Navigation principale">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `relative text-[12px] font-semibold uppercase tracking-widest transition-colors after:absolute after:-bottom-1.5 after:left-0 after:h-px after:bg-gold after:transition-all hover:text-gold-dark ${
                  isActive ? 'text-ink after:w-full' : 'text-ink-muted after:w-0'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <a
            href={simpleWhatsAppLink(settings.whatsappNumber, 'Bonjour LA CHIC STORE !')}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Nous contacter sur WhatsApp"
            className="hidden h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-ink/5 hover:text-success sm:flex"
          >
            <Phone size={18} />
          </a>
          <a
            href={settings.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className="hidden h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-ink/5 hover:text-gold-dark sm:flex"
          >
            <Instagram size={18} />
          </a>
          <button
            onClick={openCart}
            aria-label={`Panier (${count} articles)`}
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-ink/5"
          >
            <ShoppingBag size={19} />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink-deep">
                {count}
              </span>
            )}
          </button>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={open}
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-ink/5 md:hidden"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-ink/8 bg-ivory md:hidden"
            aria-label="Navigation mobile"
          >
            <div className="container-lux flex flex-col gap-1 py-4">
              {NAV_LINKS.map((link, i) => (
                <motion.div
                  key={link.to}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <NavLink
                    to={link.to}
                    className={({ isActive }) =>
                      `block rounded-lg px-4 py-3 font-display text-lg font-semibold uppercase tracking-widest ${
                        isActive ? 'bg-beige-light text-ink' : 'text-ink-muted'
                      }`
                    }
                  >
                    {link.label}
                  </NavLink>
                </motion.div>
              ))}
              <div className="mt-2 flex gap-3 px-4 pb-2">
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/15 text-ink"
                >
                  <Instagram size={18} />
                </a>
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/15 text-ink"
                >
                  <Facebook size={18} />
                </a>
                <a
                  href={simpleWhatsAppLink(settings.whatsappNumber, 'Bonjour LA CHIC STORE !')}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/15 text-success"
                >
                  <Phone size={18} />
                </a>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
