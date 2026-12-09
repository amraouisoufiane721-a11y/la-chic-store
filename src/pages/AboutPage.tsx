import { useEffect } from 'react';
import { MapPin, Star, Truck, Users } from 'lucide-react';
import { ButtonLink } from '../components/ui/Button';
import { Img } from '../components/ui/Img';
import { Reveal } from '../components/ui/Section';
import { useSettings } from '../context/SettingsContext';

export function AboutPage() {
  const { settings } = useSettings();

  useEffect(() => {
    document.title = 'À propos — LA CHIC STORE';
  }, []);

  return (
    <main className="bg-ivory">
      {/* Header */}
      <section className="bg-ink-deep py-20 text-ivory md:py-28">
        <div className="container-lux max-w-3xl text-center">
          <Reveal>
            <p className="text-[11px] font-semibold uppercase tracking-ultra text-gold">Notre histoire</p>
            <h1 className="heading-serif mt-4 text-4xl leading-tight md:text-6xl">
              Le style, sans détour
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-ivory/65">
              {settings.storeName} — boutique de mode masculine moderne au cœur de Béni Mellal.
              Une sélection pointue, des vrais conseils, et des pièces qui durent.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Story */}
      <section className="py-20 md:py-28">
        <div className="container-lux grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <div className="grid grid-cols-2 gap-4">
              <Img
                src="https://images.pexels.com/photos/17086263/pexels-photo-17086263.jpeg?auto=compress&cs=tinysrgb&w=600&h=800&fit=crop"
                alt="LA CHIC STORE — look urbain"
                className="aspect-[3/4] w-full rounded-lg object-cover"
              />
              <Img
                src="https://images.pexels.com/photos/17459735/pexels-photo-17459735.jpeg?auto=compress&cs=tinysrgb&w=600&h=800&fit=crop"
                alt="LA CHIC STORE — style street"
                className="mt-10 aspect-[3/4] w-full rounded-lg object-cover"
              />
            </div>
          </Reveal>
          <div>
            <Reveal>
              <h2 className="heading-serif text-3xl leading-tight text-ink md:text-4xl">
                Née à Béni Mellal,
                <br />
                pensée pour toute la génération
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-7 text-base leading-relaxed text-ink-muted">
                {settings.storeName} est une boutique de mode masculine indépendante installée à
                Massira 1, Béni Mellal. Notre mission : rendre le streetwear premium accessible,
                sans compromis sur la qualité ni sur le conseil.
              </p>
              <p className="mt-4 text-base leading-relaxed text-ink-muted">
                Nous sélectionnons chaque pièce nous-mêmes — tissus, coupes, finitions. Nos photos
                montrent les vrais produits, portés en conditions réelles. Ce que vous voyez est ce
                que vous recevez.
              </p>
              <p className="mt-4 text-base leading-relaxed text-ink-muted">
                Commandez en ligne via WhatsApp ou passez nous voir en boutique : l'équipe vous
                accueille et vous conseille en personne, du choix de la taille aux dernières
                nouveautés.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-ivory-dark py-20 md:py-24">
        <div className="container-lux">
          <Reveal>
            <h2 className="heading-serif text-center text-3xl text-ink md:text-4xl">
              Ce qui nous distingue
            </h2>
          </Reveal>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Users,
                title: `${settings.followersLabel} abonnés`,
                text: `Une communauté fidèle sur Instagram ${settings.instagramHandle}.`,
              },
              {
                icon: MapPin,
                title: 'Boutique physique',
                text: 'Un vrai lieu à Massira 1, Béni Mellal — venez nous voir.',
              },
              {
                icon: Truck,
                title: 'Livraison nationale',
                text: 'Partout au Maroc, paiement à la livraison.',
              },
              {
                icon: Star,
                title: 'Sélection exigeante',
                text: 'Chaque pièce est choisie et vérifiée par nos soins.',
              },
            ].map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 0.07}>
                <div className="flex h-full flex-col items-center gap-3 bg-ivory p-8 text-center">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-beige-light text-gold-dark">
                    <Icon size={22} />
                  </span>
                  <h3 className="font-display text-base font-bold uppercase tracking-widest text-ink">
                    {title}
                  </h3>
                  <p className="text-sm leading-relaxed text-ink-muted">{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 text-center md:py-24">
        <div className="container-lux">
          <Reveal>
            <h2 className="heading-serif text-3xl text-ink md:text-4xl">
              Envie de découvrir la sélection ?
            </h2>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <ButtonLink to="/boutique" variant="dark" size="lg">
                Voir la boutique
              </ButtonLink>
              <ButtonLink to="/contact" variant="outline" size="lg">
                Nous contacter
              </ButtonLink>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
