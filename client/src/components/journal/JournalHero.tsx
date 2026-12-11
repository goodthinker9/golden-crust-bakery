import { m, useReducedMotion } from 'framer-motion';
import { storyCount } from './journalData';

interface JournalHeroProps {
  total: number;
}

export function JournalHero({ total }: JournalHeroProps) {
  const reduce = useReducedMotion();

  return (
    <section className="jrn-hero">
      <div className="jrn-hero__inner">
        <div className="jrn-hero__main">
          <m.p
            className="jrn-eyebrow"
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.19, 1, 0.22, 1] }}
          >
            <span className="jrn-dot" aria-hidden />
            Journal
          </m.p>

          <h1 className="jrn-hero__title">
            <m.span
              initial={reduce ? false : { opacity: 0, y: 34 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.05, ease: [0.19, 1, 0.22, 1] }}
            >
              From the
            </m.span>
            <m.span
              className="jrn-mark"
              initial={reduce ? false : { opacity: 0, y: 34 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16, ease: [0.19, 1, 0.22, 1] }}
            >
              bakery.
            </m.span>

            <m.img
              className="jrn-hero__cutout"
              src="/images/hero-croissant.webp"
              alt=""
              aria-hidden
              decoding="async"
              initial={reduce ? false : { opacity: 0, scale: 0.85, rotate: -18 }}
              animate={
                reduce
                  ? { opacity: 1, scale: 1, rotate: -9 }
                  : {
                      opacity: 1,
                      scale: 1,
                      rotate: [-9, -6, -9],
                      y: [0, -10, 0],
                      transition: {
                        opacity: { duration: 0.6, delay: 0.2 },
                        scale: { duration: 0.7, delay: 0.2, ease: [0.19, 1, 0.22, 1] },
                        rotate: { duration: 9, repeat: Infinity, ease: 'easeInOut' },
                        y: { duration: 9, repeat: Infinity, ease: 'easeInOut' },
                      },
                    }
              }
            />
          </h1>
        </div>

        <m.div
          className="jrn-hero__aside"
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25, ease: [0.19, 1, 0.22, 1] }}
        >
          <p>
            Notes from the people who get up before the sun: how we bake, what we pour,
            and how to keep a loaf alive for a week.
          </p>
          <p className="jrn-hero__count">
            <span aria-hidden>—</span> {storyCount(total)} stories
          </p>
        </m.div>
      </div>
    </section>
  );
}
