import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export function SectionHeader({
  eyebrow,
  title,
  action,
  dark = false,
}: {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
  dark?: boolean;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-6 md:mb-14">
      <div>
        {eyebrow && (
          <motion.p
            initial={reduce ? false : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.5 }}
            className={`mb-3 text-[11px] font-semibold uppercase tracking-ultra ${
              dark ? 'text-gold-light' : 'text-gold-dark'
            }`}
          >
            {eyebrow}
          </motion.p>
        )}
        <motion.h2
          initial={reduce ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, delay: 0.08 }}
          className={`heading-serif text-3xl leading-tight md:text-5xl ${
            dark ? 'text-ivory' : 'text-ink'
          }`}
        >
          {title}
        </motion.h2>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

export function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
