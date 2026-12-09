import { ReactNode } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { getLenis } from '@/lib/lenis';

interface HeroAction {
  label: string;
  to: string;
}

/** In-page anchors need to go through Lenis, otherwise the smooth-scroll
 *  wrapper swallows the browser's native hash jump and nothing moves. */
function scrollToAnchor(hash: string) {
  const target = document.getElementById(hash.replace(/^#/, ''));
  if (!target) return;
  const lenis = getLenis();
  if (lenis) {
    lenis.scrollTo(target, { offset: -80, duration: 1.1 });
  } else {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

interface EditorialPageHeroProps {
  eyebrow: string;
  title: ReactNode;
  description: string;
  image: string;
  imageAlt: string;
  stamp: string;
  stampDetail: string;
  primaryAction?: HeroAction;
  secondaryAction?: HeroAction;
}

export function EditorialPageHero({
  eyebrow,
  title,
  description,
  image,
  imageAlt,
  stamp,
  stampDetail,
  primaryAction,
  secondaryAction,
}: EditorialPageHeroProps) {
  const reduceMotion = useReducedMotion();

  return (
    <section className="editorial-hero">
      <m.div
        className="editorial-hero__copy"
        initial={reduceMotion ? false : { opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: [0.19, 1, 0.22, 1] }}
      >
        <p className="editorial-hero__eyebrow">{eyebrow}</p>
        <h1 className="editorial-hero__title">{title}</h1>
        <p className="editorial-hero__description">{description}</p>

        {(primaryAction || secondaryAction) && (
          <div className="editorial-hero__actions">
            {primaryAction && (
              primaryAction.to.startsWith('#') ? (
                <a
                  href={primaryAction.to}
                  onClick={(event) => { event.preventDefault(); scrollToAnchor(primaryAction.to); }}
                >
                  <Button size="md">{primaryAction.label}</Button>
                </a>
              ) : (
                <Link to={primaryAction.to}>
                  <Button size="md">{primaryAction.label}</Button>
                </Link>
              )
            )}
            {secondaryAction && (
              secondaryAction.to.startsWith('#') ? (
                <a
                  href={secondaryAction.to}
                  onClick={(event) => { event.preventDefault(); scrollToAnchor(secondaryAction.to); }}
                >
                  <Button size="md" variant="outline">{secondaryAction.label}</Button>
                </a>
              ) : (
                <Link to={secondaryAction.to}>
                  <Button size="md" variant="outline">{secondaryAction.label}</Button>
                </Link>
              )
            )}
          </div>
        )}
      </m.div>

      <m.figure
        className="editorial-hero__art"
        initial={reduceMotion ? false : { opacity: 0, scale: 0.96, rotate: 1.5 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 0.9, delay: 0.12, ease: [0.19, 1, 0.22, 1] }}
      >
        <img
          className="editorial-hero__image"
          src={image}
          alt={imageAlt}
          width={1400}
          height={900}
          loading="lazy"
          decoding="async"
        />
        <figcaption className="editorial-hero__stamp">
          {stamp}
          <span>{stampDetail}</span>
        </figcaption>
      </m.figure>
    </section>
  );
}
