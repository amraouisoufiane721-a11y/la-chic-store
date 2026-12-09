import { MapPin, MessageCircle, Truck } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { Button } from '../ui/Button';
import { Reveal } from '../ui/Section';
import { simpleWhatsAppLink } from '../../lib/format';

export function ContactCta() {
  const { settings } = useSettings();
  const waLink = simpleWhatsAppLink(
    settings.whatsappNumber,
    `Bonjour ${settings.storeName} ! J'aimerais avoir plus d'informations sur vos produits.`
  );

  return (
    <section className="relative overflow-hidden bg-ink py-20 md:py-28">
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-gold/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-gold/5 blur-3xl"
        aria-hidden="true"
      />
      <div className="container-lux relative text-center">
        <Reveal>
          <p className="text-[11px] font-semibold uppercase tracking-ultra text-gold">
            Parlons style
          </p>
          <h2 className="heading-serif mx-auto mt-4 max-w-2xl text-3xl leading-tight text-ivory md:text-5xl">
            Une question ? Un conseil style ?
            <br />
            <span className="text-gold">On vous répond directement.</span>
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-ivory/60">
            Notre équipe vous conseille sur les tailles, les disponibilités et les
            dernières nouveautés. Réponse rapide en journée.
          </p>
        </Reveal>

        <Reveal delay={0.15}>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <a href={waLink} target="_blank" rel="noopener noreferrer">
              <Button variant="gold" size="lg">
                <MessageCircle size={17} />
                Discuter sur WhatsApp
              </Button>
            </a>
            <a href={settings.mapsUrl} target="_blank" rel="noopener noreferrer">
              <Button
                variant="outline"
                size="lg"
                className="!border-ivory/25 !text-ivory hover:!bg-ivory hover:!text-ink"
              >
                <MapPin size={16} />
                Voir sur Google Maps
              </Button>
            </a>
          </div>
        </Reveal>

        <Reveal delay={0.25}>
          <div className="mx-auto mt-14 grid max-w-3xl grid-cols-1 gap-6 sm:grid-cols-3">
            {[
              { icon: Truck, label: 'Livraison', text: 'Partout au Maroc' },
              { icon: MapPin, label: 'Boutique', text: 'Massira 1, Béni Mellal' },
              { icon: MessageCircle, label: 'WhatsApp', text: '+212 6 15 61 44 51' },
            ].map(({ icon: Icon, label, text }) => (
              <div key={label} className="flex flex-col items-center gap-2">
                <Icon size={20} className="text-gold" />
                <p className="text-[11px] font-semibold uppercase tracking-widest2 text-ivory/50">
                  {label}
                </p>
                <p className="text-sm font-medium text-ivory">{text}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
