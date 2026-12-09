import { MapPin, MessageCircle, Star, Truck } from 'lucide-react';
import { Reveal } from '../ui/Section';
import { ButtonLink } from '../ui/Button';
import { Img } from '../ui/Img';
import { useSettings } from '../../context/SettingsContext';

export function BrandStory() {
  const { settings } = useSettings();

  return (
    <section className="bg-ivory py-20 md:py-28">
      <div className="container-lux grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <Reveal className="relative">
          <div className="grid grid-cols-2 gap-4">
            <Img
              src="https://images.pexels.com/photos/6897986/pexels-photo-6897986.jpeg?auto=compress&cs=tinysrgb&w=600&h=800&fit=crop"
              alt="LA CHIC STORE — mode au Maroc"
              className="aspect-[3/4] w-full rounded-lg object-cover"
            />
            <Img
              src="https://images.pexels.com/photos/7596631/pexels-photo-7596631.jpeg?auto=compress&cs=tinysrgb&w=600&h=800&fit=crop"
              alt="LA CHIC STORE — streetwear premium"
              className="mt-10 aspect-[3/4] w-full rounded-lg object-cover"
            />
          </div>
          <div className="absolute -bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-4 bg-ink-deep px-7 py-5 shadow-2xl">
            <span className="heading-serif text-4xl text-gold">{settings.followersLabel}</span>
            <span className="text-[10px] font-semibold uppercase tracking-widest2 leading-relaxed text-ivory/70">
              abonnés
              <br />
              Instagram
            </span>
          </div>
        </Reveal>

        <div>
          <Reveal>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-ultra text-gold-dark">
              Notre histoire
            </p>
            <h2 className="heading-serif text-3xl leading-tight text-ink md:text-5xl">
              Une boutique née à
              <br />
              Béni Mellal
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-7 text-base leading-relaxed text-ink-muted">
              {settings.storeName} est né d'une conviction simple : le style n'a pas besoin d'être compliqué. Depuis notre boutique à Massira 1, nous sélectionnons des
              pièces streetwear et mode masculine qui allient qualité, confort et attitude.
            </p>
            <p className="mt-4 text-base leading-relaxed text-ink-muted">
              Chaque pièce est choisie avec exigence, photographiée telle quelle, et livrée
              partout au Maroc. Venez nous rendre visite en boutique ou commandez directement
              via WhatsApp — on vous répond en personne.
            </p>
          </Reveal>
          <Reveal delay={0.2}>
            <ul className="mt-9 space-y-4">
              {[
                { icon: MapPin, text: 'Boutique physique à Massira 1, Béni Mellal' },
                { icon: Truck, text: 'Livraison dans tout le Maroc, paiement à la livraison' },
                { icon: Star, text: 'Sélection premium vérifiée en personne' },
                { icon: MessageCircle, text: 'Commande simple et directe via WhatsApp' },
              ].map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-beige-light text-gold-dark">
                    <Icon size={17} />
                  </span>
                  <span className="text-sm font-medium text-ink">{text}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.3}>
            <div className="mt-10 flex flex-wrap gap-4">
              <ButtonLink to="/a-propos" variant="dark">
                Découvrir la marque
              </ButtonLink>
              <ButtonLink to="/contact" variant="outline">
                Nous rendre visite
              </ButtonLink>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
