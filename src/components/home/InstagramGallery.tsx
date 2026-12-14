import { Instagram, ArrowUpRight } from 'lucide-react';
import { GALLERY_IMAGES } from '../../lib/seedData';
import { useSettings } from '../../context/SettingsContext';
import { Img } from '../ui/Img';
import { SectionHeader } from '../ui/Section';

export function InstagramGallery() {
  const { settings } = useSettings();

  return (
    <section className="bg-ivory py-20 md:py-28">
      <div className="container-lux">
        <SectionHeader
          eyebrow="Instagram"
          title={`Suivez ${settings.instagramHandle}`}
          action={settings.instagramUrl ? (<a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2 border border-ink/20 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-widest text-ink transition hover:border-gold hover:bg-gold hover:text-ink-deep"
            >
              <Instagram size={15} />
              {settings.followersLabel} abonnés
              <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>) : undefined
          }
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {GALLERY_IMAGES.map((img) => (
            settings.instagramUrl ? (<a
              key={img.src}
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-square overflow-hidden bg-beige-light"
              aria-label={`Voir sur Instagram : ${img.alt}`}
            >
              <Img
                src={img.src}
                alt={img.alt}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-ink-deep/0 opacity-0 transition-all duration-300 group-hover:bg-ink-deep/40 group-hover:opacity-100">
                <Instagram size={22} className="text-ivory" />
              </div>
            </a>) : null
          ))}
        </div>
      </div>
    </section>
  );
}
