import { useEffect } from 'react';
import { Clock, MapPin, MessageCircle, Navigation, Phone, AtSign, Facebook, Instagram, Truck } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { Reveal } from '../components/ui/Section';
import { simpleWhatsAppLink } from '../lib/format';

export function ContactPage() {
  const { settings } = useSettings();

  useEffect(() => {
    document.title = 'Contact — LA CHIC STORE';
  }, []);

  const waLink = simpleWhatsAppLink(
    settings.whatsappNumber,
    `Bonjour ${settings.storeName} ! J'ai une question.`
  );

  return (
    <main className="bg-ivory">
      <section className="border-b border-ink/8 bg-ivory-dark py-16 md:py-24">
        <div className="container-lux max-w-2xl">
          <Reveal>
            <p className="text-[11px] font-semibold uppercase tracking-ultra text-gold-dark">Contact</p>
            <h1 className="heading-serif mt-3 text-4xl text-ink md:text-6xl">Parlons-en</h1>
            <p className="mt-5 text-base leading-relaxed text-ink-muted">
              Une question sur une pièce, une taille ou une livraison ? WhatsApp est le moyen le
              plus rapide de nous joindre — réponse en journée.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container-lux grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* WhatsApp */}
          <Reveal>
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex h-full flex-col gap-4 border border-ink/10 bg-white p-8 transition hover:border-success"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
                <MessageCircle size={20} />
              </span>
              <h2 className="font-display text-lg font-bold uppercase tracking-widest text-ink">WhatsApp</h2>
              <p className="text-sm text-ink-muted">Le plus rapide — commandes et conseils.</p>
              <span className="mt-auto font-display text-base font-semibold text-ink transition group-hover:text-success">
                +212 6 15 61 44 51
              </span>
            </a>
          </Reveal>

          {/* Instagram / Facebook / Threads */}
          <Reveal delay={0.07}>
            <div className="flex h-full flex-col gap-4 border border-ink/10 bg-white p-8">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-beige-light text-gold-dark">
                <Instagram size={20} />
              </span>
              <h2 className="font-display text-lg font-bold uppercase tracking-widest text-ink">Réseaux</h2>
              <div className="space-y-3 text-sm">
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-ink-muted transition hover:text-gold-dark"
                >
                  <Instagram size={15} /> {settings.instagramHandle}
                </a>
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-ink-muted transition hover:text-gold-dark"
                >
                  <Facebook size={15} /> Chic Store
                </a>
                <a
                  href={settings.threadsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-ink-muted transition hover:text-gold-dark"
                >
                  <AtSign size={15} /> {settings.instagramHandle}
                </a>
              </div>
            </div>
          </Reveal>

          {/* Store */}
          <Reveal delay={0.14}>
            <div className="flex h-full flex-col gap-4 border border-ink/10 bg-white p-8">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-beige-light text-gold-dark">
                <MapPin size={20} />
              </span>
              <h2 className="font-display text-lg font-bold uppercase tracking-widest text-ink">Boutique</h2>
              <p className="text-sm leading-relaxed text-ink-muted">{settings.address}</p>
              <a
                href={settings.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-widest text-gold-dark underline underline-offset-4"
              >
                <Navigation size={14} />
                Ouvrir dans Google Maps
              </a>
            </div>
          </Reveal>
        </div>

        {/* Delivery banner */}
        <Reveal delay={0.2}>
          <div className="container-lux mt-10">
            <div className="flex flex-col items-center gap-4 bg-ink px-8 py-10 text-center text-ivory md:flex-row md:text-left">
              <Truck size={30} className="shrink-0 text-gold" />
              <div>
                <h3 className="font-display text-lg font-bold uppercase tracking-widest">
                  Livraison dans tout le Maroc
                </h3>
                <p className="mt-1 text-sm text-ivory/65">{settings.deliveryInfo}</p>
              </div>
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 bg-gold px-6 py-3 text-[12px] font-bold uppercase tracking-widest text-ink-deep transition hover:bg-gold-dark md:ml-auto md:mt-0"
              >
                <Phone size={15} />
                Commander maintenant
              </a>
            </div>
          </div>
        </Reveal>

        {/* Hours */}
        <Reveal delay={0.25}>
          <div className="container-lux mt-10">
            <div className="flex items-start gap-4 border border-ink/10 bg-white p-8">
              <Clock size={22} className="mt-1 shrink-0 text-gold-dark" />
              <div>
                <h3 className="font-display text-base font-bold uppercase tracking-widest text-ink">
                  Horaires d'ouverture
                </h3>
                <p className="mt-2 text-sm text-ink-muted">
                  Ouvert tous les jours — passez nous voir à Massira 1, Béni Mellal. Horaires
                  détaillés disponibles sur WhatsApp.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
