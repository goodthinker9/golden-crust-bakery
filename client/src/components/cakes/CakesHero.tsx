import { useRef } from 'react';
import { m, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { HERO_CAKE_IMAGE } from './cakeData';

interface CakesHeroProps {
  onOrder: () => void;
  onBrowse: () => void;
}

const EASE = [0.19, 1, 0.22, 1] as const;

export function CakesHero({ onOrder, onBrowse }: CakesHeroProps) {
  const reduce = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start start', 'end start'] });
  const cakeY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const cakeRotate = useTransform(scrollYProgress, [0, 1], [0, -4]);

  return (
    <section className="cakes-hero" ref={sectionRef}>
      <div className="cakes-hero__inner">
        <div className="cakes-hero__copy">
          <m.p
            className="cakes-hero__eyebrow"
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <span className="cakes-hero__dot" aria-hidden />
            Celebration cakes · made to order
          </m.p>

          <h1 className="cakes-hero__title">
            <m.span
              className="cakes-hero__line"
              initial={reduce ? false : { opacity: 0, y: 34 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.06, ease: EASE }}
            >
              Tell us the day.
            </m.span>
            <m.span
              className="cakes-hero__line cakes-hero__line--marked"
              initial={reduce ? false : { opacity: 0, y: 34 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.16, ease: EASE }}
            >
              <span className="cakes-mark">We bake the cake.</span>
            </m.span>
          </h1>

          <m.p
            className="cakes-hero__desc"
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.28, ease: EASE }}
          >
            Pick a cake, pick a size, tell us what to write on it. We bake it the
            morning of collection and box it while it is still cooling.
          </m.p>

          <m.div
            className="cakes-hero__actions"
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.36, ease: EASE }}
          >
            <button type="button" className="cakes-btn cakes-btn--dark" onClick={onOrder}>
              Order a cake <span aria-hidden>→</span>
            </button>
            <button type="button" className="cakes-btn cakes-btn--ghost" onClick={onBrowse}>
              See the cakes
            </button>
          </m.div>

          <m.p
            className="cakes-hero__meta"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.46 }}
          >
            48 hours&apos; notice · collected from any branch · pay when you collect
          </m.p>
        </div>

        <m.div
          className="cakes-hero__art"
          style={reduce ? undefined : { y: cakeY, rotate: cakeRotate }}
          initial={reduce ? false : { opacity: 0, scale: 0.94, y: 26 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
        >
          <span className="cakes-hero__glow" aria-hidden />
          <img
            className="cakes-hero__cake"
            src={HERO_CAKE_IMAGE}
            alt="Chocolate drip cake on a cake stand"
            width={865}
            height={900}
            fetchPriority="high"
            decoding="async"
          />
          <span className="cakes-hero__tag">
            <strong>Baked this morning</strong>
            <small>Made to order · 48 hours</small>
          </span>
        </m.div>
      </div>
    </section>
  );
}
