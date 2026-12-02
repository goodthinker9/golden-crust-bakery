import { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

interface HeroAction {
  label: string;
  to: string;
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
      <motion.div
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
              <Link to={primaryAction.to}>
                <Button size="md">{primaryAction.label}</Button>
              </Link>
            )}
            {secondaryAction && (
              <Link to={secondaryAction.to}>
                <Button size="md" variant="outline">{secondaryAction.label}</Button>
              </Link>
            )}
          </div>
        )}
      </motion.div>

      <motion.figure
        className="editorial-hero__art"
        initial={reduceMotion ? false : { opacity: 0, scale: 0.96, rotate: 1.5 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 0.9, delay: 0.12, ease: [0.19, 1, 0.22, 1] }}
      >
        <img className="editorial-hero__image" src={image} alt={imageAlt} />
        <figcaption className="editorial-hero__stamp">
          {stamp}
          <span>{stampDetail}</span>
        </figcaption>
      </motion.figure>
    </section>
  );
}
