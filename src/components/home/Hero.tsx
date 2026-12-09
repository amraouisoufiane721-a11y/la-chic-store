import { ArrowRight } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
const Hero3D = lazy(() =>
  import('../three/Hero3D').then((m) => ({ default: m.Hero3D }))
);
import { ButtonLink } from '../ui/Button';
import { useSettings } from '../../context/SettingsContext';

export function Hero() {
  const { settings } = useSettings();
  const reduce = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-ink-deep text-ivory">
      <div className="absolute inset-0" aria-hidden="true">
        <Suspense fallback={<div className="h-full w-full bg-gradient-to-br from-ink-soft to-ink-deep" />}>
          <Hero3D />
        </Suspense>
      </div>
      <div
        className="absolute inset-0 bg-gradient-to-r from-ink-deep via-ink-deep/75 to-transparent"
        aria-hidden="true"
      />

      <div className="container-lux relative flex min-h-[88vh] items-center py-24 md:min-h-[92vh]">
        <div className="max-w-2xl">
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="mb-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-ultra text-gold"
          >
            <span className="h-px w-10 bg-gold" />
            {settings.storeName} · Béni Mellal
          </motion.p>

          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.28 }}
            className="heading-serif text-5xl leading-[1.05] text-balance md:text-7xl lg:text-8xl"
          >
            Le streetwear
            <br />
            <span className="text-gold">qui vous ressemble</span>
          </motion.h1>

          <motion.p
            initial={reduce ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.42 }}
            className="mt-7 max-w-md text-base leading-relaxed text-ivory/70 md:text-lg"
          >
            Pièces premium sélectionnées pour la génération qui ose. Boutique physique à
            Massira 1, livraison dans tout le Maroc.
          </motion.p>

          <motion.div
            initial={reduce ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.55 }}
            className="mt-10 flex flex-wrap gap-4"
          >
            <ButtonLink to="/boutique" variant="gold" size="lg">
              Découvrir la collection
              <ArrowRight size={16} />
            </ButtonLink>
            <ButtonLink to="/a-propos" variant="outline" size="lg" className="!border-ivory/30 !text-ivory hover:!bg-ivory hover:!text-ink">
              Notre histoire
            </ButtonLink>
          </motion.div>

          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.75 }}
            className="mt-14 flex items-center gap-4"
          >
            <span className="font-display text-3xl font-black text-gold">{settings.followersLabel}</span>
            <span className="max-w-[180px] text-[11px] uppercase tracking-widest2 leading-relaxed text-ivory/50">
              abonnés Instagram nous font confiance
            </span>
          </motion.div>
        </div>
      </div>

      <div
        className="pointer-events-none absolute bottom-8 right-8 hidden flex-col items-center gap-3 md:flex"
        aria-hidden="true"
      >
        <span className="text-[10px] uppercase tracking-ultra text-ivory/40 [writing-mode:vertical-lr]">
          Défilez
        </span>
        <motion.span
          animate={reduce ? {} : { scaleY: [1, 0.4, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          className="block h-14 w-px origin-top bg-gold"
        />
      </div>
    </section>
  );
}
