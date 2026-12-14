import { Instagram, Facebook, MapPin, Phone, AtSign, CreditCard } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
import { useCatalog } from '../../context/CatalogContext';
import { simpleWhatsAppLink } from '../../lib/format';

export function Footer() {
  const { settings } = useSettings();
  const { categories } = useCatalog();
  const year = new Date().getFullYear();

  return (
    <footer className="bg-ink-deep text-ivory">
      <div className="container-lux grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4 lg:py-20">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center bg-gold font-serif text-base text-ink-deep">
              LC
            </span>
            <span className="font-display text-lg font-black uppercase tracking-[0.18em]">
              {settings.storeName}
            </span>
          </div>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-ivory/60">
            Mode masculine moderne et streetwear premium. livraison dans tout le Maroc.
          </p>
          <div className="mt-6 flex gap-3">
            {settings.instagramUrl && (<a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-ivory/20 transition hover:border-gold hover:text-gold"
            >
              <Instagram size={17} />
            </a>)}
            {settings.facebookUrl && (<a
              href={settings.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-ivory/20 transition hover:border-gold hover:text-gold"
            >
              <Facebook size={17} />
            </a>)}
            {settings.threadsUrl && (<a
              href={settings.threadsUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Threads"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-ivory/20 transition hover:border-gold hover:text-gold"
            >
              <AtSign size={17} />
            </a>)}
            <a
              href={simpleWhatsAppLink(settings.whatsappNumber, 'Bonjour Codexweb !')}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-ivory/20 transition hover:border-gold hover:text-gold"
            >
              <Phone size={17} />
            </a>
          </div>
        </div>

        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-ultra text-gold">Collections</h3>
          <ul className="mt-5 space-y-3">
            {categories.slice(0, 6).map((cat) => (
              <li key={cat.id}>
                <Link
                  to={`/boutique?categorie=${cat.slug}`}
                  className="text-sm text-ivory/70 transition hover:text-gold"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-ultra text-gold">Navigation</h3>
          <ul className="mt-5 space-y-3 text-sm">
            <li><Link to="/" className="text-ivory/70 transition hover:text-gold">Accueil</Link></li>
            <li><Link to="/boutique" className="text-ivory/70 transition hover:text-gold">Boutique</Link></li>
            <li><Link to="/a-propos" className="text-ivory/70 transition hover:text-gold">À propos</Link></li>
            <li><Link to="/contact" className="text-ivory/70 transition hover:text-gold">Contact</Link></li>
            <li><Link to="/admin" className="text-ivory/40 transition hover:text-gold">Espace administrateur</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-ultra text-gold">Contact</h3>
          <ul className="mt-5 space-y-4 text-sm">
            <li className="flex items-start gap-3 text-ivory/70">
              <MapPin size={16} className="mt-0.5 shrink-0 text-gold" />
              <a href={settings.mapsUrl} target="_blank" rel="noopener noreferrer" className="transition hover:text-gold">
                {settings.address}
              </a>
            </li>
            <li className="flex items-start gap-3 text-ivory/70">
              <Phone size={16} className="mt-0.5 shrink-0 text-gold" />
              <a
                href={simpleWhatsAppLink(settings.whatsappNumber, 'Bonjour Codexweb !')}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-gold"
              >
                +212 754 742 680
              </a>
            </li>
            <li className="flex items-start gap-3 text-ivory/70">
              <CreditCard size={16} className="mt-0.5 shrink-0 text-gold" />
              <span>Paiement à la livraison partout au Maroc</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-ivory/10">
        <div className="container-lux flex flex-col items-center justify-between gap-3 py-6 text-[11px] uppercase tracking-widest text-ivory/40 sm:flex-row">
          <p>© {year} {settings.storeName} — Tous droits réservés</p>
          <p>
            {settings.instagramHandle}
          </p>
        </div>
      </div>
    </footer>
  );
}
