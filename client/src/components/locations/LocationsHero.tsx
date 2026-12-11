import { m, useReducedMotion } from 'framer-motion';
import { isLondonTimeOpen } from '@/lib/londonTime';
import type { Branch } from '@/types/api';

const EASE = [0.19, 1, 0.22, 1] as const;

export function LocationsHero({ branches }: { branches: Branch[] }) {
  const reduce = useReducedMotion();
  const openNow = branches.filter((branch) =>
    isLondonTimeOpen(branch.opens_at, branch.closes_at)
  ).length;

  return (
    <section className="loc-hero">
      <div className="loc-hero__inner">
        <div className="loc-hero__copy">
          <m.p
            className="loc-eyebrow"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <span className="loc-dot" aria-hidden />
            07:00 — Locations
          </m.p>

          <h1 className="loc-hero__title">
            <m.span
              initial={reduce ? false : { opacity: 0, y: 34 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.05, ease: EASE }}
            >
              Come by.
            </m.span>
            <m.span
              initial={reduce ? false : { opacity: 0, y: 34 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.15, ease: EASE }}
            >
              <span className="loc-marker">We are open.</span>
            </m.span>
          </h1>
        </div>

        <div className="loc-hero__aside">
          <m.p
            className="loc-hero__desc"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25, ease: EASE }}
          >
            Three shops in London and one oven. Everything is mixed, proved and baked
            in Marylebone, then carried to the other two before the doors open.
          </m.p>

          <m.p
            className="loc-hero__meta"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <b>{openNow}</b> of {branches.length} shops open right now
          </m.p>
        </div>
      </div>
    </section>
  );
}
