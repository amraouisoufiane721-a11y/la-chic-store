import { Hero } from '../components/home/Hero';
import { CategoryStrip } from '../components/home/CategoryStrip';
import { ProductShowcase } from '../components/home/ProductShowcase';
import { BrandStory } from '../components/home/BrandStory';
import { InstagramGallery } from '../components/home/InstagramGallery';
import { ContactCta } from '../components/home/ContactCta';
import { useEffect } from 'react';
import { BRAND } from '@/lib/config';

export function HomePage() {
  useEffect(() => {
    document.title = `${BRAND.name} — Mode masculine premium | Béni Mellal`;
  }, []);

  return (
    <main>
      <Hero />
      <CategoryStrip />
      <ProductShowcase
        eyebrow="Nouveautés"
        title="Dernières arrivées"
        filter={(p) => p.newArrival}
        limit={4}
      />
      <ProductShowcase
        eyebrow="Les plus demandés"
        title="Meilleures ventes"
        filter={(p) => p.featured}
        limit={4}
        dark
      />
      <BrandStory />
      <InstagramGallery />
      <ContactCta />
    </main>
  );
}
