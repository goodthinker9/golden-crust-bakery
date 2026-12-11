import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { m, useReducedMotion, useScroll, useTransform } from 'framer-motion';

const EASE = [0.19, 1, 0.22, 1] as const;

interface CoffeeHeroProps {
  onOrderBeans: () => void;
}

export function CoffeeHero({ onOrderBeans }: CoffeeHeroProps) {
  const reduce = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] });
  const photoY = useTransform(scrollYProgress, [0, 1], [0, 60]);

  return (
    <section className="cof-hero" ref={sectionRef}>
      <div className="cof-hero__inner">
        <div className="cof-hero__copy">
          <m.p
            className="cof-eyebrow cof-eyebrow--dark"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <span className="cof-dot" aria-hidden />
            Coffee · roasted in small batches
          </m.p>

          <h1 className="cof-hero__title">
            <m.span
              initial={reduce ? false : { opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.05, ease: EASE }}
            >
              Roasted on Tuesdays.
            </m.span>
            <m.span
              className="cof-gold"
              initial={reduce ? false : { opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15, ease: EASE }}
            >
              Poured all week.
            </m.span>
          </h1>

          <m.p
            className="cof-hero__desc"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25, ease: EASE }}
          >
            Four coffees, roasted every Tuesday and sold whole bean or ground for
            your brewer. The bar pulls the same beans all week.
          </m.p>

          <m.div
            className="cof-hero__actions"
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.33, ease: EASE }}
          >
            <button type="button" className="cof-btn cof-btn--gold" onClick={onOrderBeans}>
              Order beans <span aria-hidden>→</span>
            </button>
            <Link to="/locations" className="cof-btn cof-btn--outline">
              Find a shop
            </Link>
          </m.div>
        </div>

        <m.figure
          className="cof-hero__art"
          style={reduce ? undefined : { y: photoY }}
          initial={reduce ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
        >
          <img
            src="/images/coffee/pour-over.webp"
            alt="Water poured over a V60 filter on a dark counter"
            width={1400}
            height={933}
            fetchPriority="high"
            decoding="async"
          />
          <figcaption>V60 · 15 g in · 250 ml out</figcaption>
        </m.figure>
      </div>
    </section>
  );
}
