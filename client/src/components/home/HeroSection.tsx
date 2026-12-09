import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { useBranches, useBranchToday } from '@/hooks/useBranches';
import { formatLondonTime, getLondonTimeParts } from '@/lib/londonTime';
import type { InventoryItem, Branch } from '@/types/api';

// Bakery photography — soft backdrop and the cut-out pastry on cream
const BACKDROP =
  'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=1600&q=75';
const FLOAT_TOP = '/images/hero-croissant.webp';
const CHIP_FALLBACK = '/images/hero-croissant.webp';
const FLOAT_TOP_SRCSET =
  '/images/hero-croissant-480.webp 480w, /images/hero-croissant.webp 817w';

/** Floating product photo — soft organic blob shape with shadow */
function FloatingPhoto({
  src,
  alt,
  size,
  delay,
}: {
  src: string;
  alt: string;
  size: string;
  delay: number;
}) {
  const reduced = useReducedMotion();
  return (
    <m.img
      src={src}
      srcSet={FLOAT_TOP_SRCSET}
      sizes="(max-width: 480px) 70vw, (max-width: 900px) 40vw, 817px"
      alt={alt}
      width={817}
      height={866}
      className="hero-float"
      style={{ width: size }}
      loading="eager"
      fetchPriority="high"
      decoding="async"
      initial={{ opacity: 1, scale: 0.75, rotate: -12, y: 0 }}
      animate={
        reduced
          ? { opacity: 1, scale: 1, rotate: -6 }
          : { opacity: 1, scale: 1, rotate: -6, y: [0, -14, 0] }
      }
      transition={
        reduced
          ? { opacity: { delay, duration: 0.7 }, scale: { delay, duration: 0.7 }, rotate: { delay, duration: 0.7 } }
          : {
              opacity: { delay, duration: 0.7 },
              scale: { delay, duration: 0.7, ease: [0.19, 1, 0.22, 1] },
              rotate: { delay, duration: 0.7 },
              y: { delay: delay + 0.7, duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
            }
      }
      aria-hidden={alt === ''}
    />
  );
}

/** Live chip — from today's inventory at the featured branch */
function LiveChip({ slug }: { slug: string }) {
  const { data: inventory = [] } = useBranchToday(slug);
  const available = (inventory as InventoryItem[]).filter((i) => !i.sold_out_at && i.qty_left > 0);
  const item = available[0];
  if (!item?.products) {
    return (
      <div className="hero-chip" aria-label="Featured bakery item">
        <Link to="/menu" className="hero-chip__link">
          <img
            src={FLOAT_TOP}
            alt=""
            width={64}
            height={64}
            loading="lazy"
            decoding="async"
            className="hero-chip__image"
          />
          <span className="hero-chip__copy">
            <span className="hero-chip__badge">Bakery favourite</span>
            <strong>Butter croissant</strong>
            <small>Fresh from the bakery</small>
          </span>
        </Link>
      </div>
    );
  }

  const readyTime = item.ready_at ? formatLondonTime(new Date(item.ready_at)) : null;
  const isLow = item.qty_left <= 5;

  return (
    <m.div
      initial={{ opacity: 0, y: 16, rotate: 6 }}
      animate={{ opacity: 1, y: 0, rotate: 2 }}
      transition={{ delay: 1.05, duration: 0.55, ease: [0.19, 1, 0.22, 1] }}
      className="hero-chip"
    >
      <Link to={`/menu/${item.products.slug}`} className="hero-chip__link">
        <img
          src={item.products.image_url ?? CHIP_FALLBACK}
          alt=""
          width={64}
          height={64}
          loading="lazy"
          decoding="async"
          className="hero-chip__image"
          onError={(e) => { e.currentTarget.src = CHIP_FALLBACK; }}
        />
        <span className="hero-chip__copy">
          <span className="hero-chip__badge">{isLow ? 'Last few' : 'Just out'}</span>
          <strong>{item.products.name}</strong>
          <small>
            out of the oven {readyTime ?? 'now'} · £{item.products.price.toFixed(2)}
          </small>
        </span>
      </Link>
    </m.div>
  );
}

function branchStatusPill(branch: Branch | undefined) {
  if (!branch) return null;
  const { hour, minute } = getLondonTimeParts(new Date());
  const [oh, om] = branch.opens_at.split(':').map(Number);
  const [ch, cm] = branch.closes_at.split(':').map(Number);
  const mins = hour * 60 + minute;
  const open = mins >= oh * 60 + om && mins < ch * 60 + cm;
  const hhmm = (t: number) =>
    `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  return (
    <span className="hero-status">
      <span className={`hero-status__dot ${open ? 'hero-status__dot--open' : ''}`} aria-hidden />
      {open
        ? `Open now · until ${hhmm(ch * 60 + cm)}`
        : `Opens at ${hhmm(oh * 60 + om)}`}
    </span>
  );
}

export default function HeroSection() {
  const { data: branches = [] } = useBranches();
  const featured = (branches as Branch[])[0];
  const [headlineIndex, setHeadlineIndex] = useState(0);
  const reducedMotion = useReducedMotion();
  const headline = headlineIndex === 0 ? ['Baked', 'at five.'] : ['Gone', 'by noon.'];

  useEffect(() => {
    if (reducedMotion) return;
    const interval = window.setInterval(() => {
      setHeadlineIndex((current) => (current === 0 ? 1 : 0));
    }, 20_000);
    return () => window.clearInterval(interval);
  }, [reducedMotion]);

  return (
    <section className="hero">
      {/* Backdrop photo */}
      <m.img
        src={BACKDROP}
        alt="Inside the bakery, early morning"
        width={1600}
        height={1067}
        loading="lazy"
        decoding="async"
        className="hero__backdrop"
        initial={{ opacity: 0, scale: 1.05 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.6, ease: [0.19, 1, 0.22, 1] }}
      />
      <div className="hero__veil" aria-hidden />

      {/* Live chip anchored to the headline block */}
      <LiveChip slug={featured?.slug ?? 'marylebone'} />

      <div className="hero__content">
        <h1 className="hero__title" aria-label={headline.join(' ')}>
          <AnimatePresence mode="wait" initial={false}>
            <m.span
              key={headline[0]}
              className="hero__word"
              initial={reducedMotion ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -32 }}
              transition={{
                delay: headlineIndex === 0 ? 0.25 : 0,
                duration: 0.7,
                ease: [0.19, 1, 0.22, 1],
              }}
            >
              {headline[0]}
            </m.span>
          </AnimatePresence>
          <FloatingPhoto
            src={FLOAT_TOP}
            alt=""
            size="clamp(16rem, 28vw, 23rem)"
            delay={0.5}
          />
          <AnimatePresence mode="wait" initial={false}>
            <m.span
              key={headline[1]}
              className="hero__word"
              initial={reducedMotion ? false : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -32 }}
              transition={{
                delay: headlineIndex === 0 ? 0.55 : 0.08,
                duration: 0.7,
                ease: [0.19, 1, 0.22, 1],
              }}
            >
              {headline[1]}
            </m.span>
          </AnimatePresence>
        </h1>

        <div className="hero__footer">
          <m.div
            className="hero__message"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.75, duration: 0.5 }}
          >
            <p className="hero__eyebrow">
              {branchStatusPill(featured) ?? 'Baked fresh every morning'}
            </p>
            <p className="hero__sub">
              Sourdough, flaky pastries, and coffee made before the city wakes.
              Come early; when today's bake is gone, it is gone.
            </p>
          </m.div>

          <m.div
            className="hero__actions"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.9, duration: 0.45 }}
          >
            <Link to="/order" className="hero__cta hero__cta--primary">
              Pre-order for tomorrow <span aria-hidden>→</span>
            </Link>
            <Link to="/menu" className="hero__cta hero__cta--outline">
              Explore the menu
            </Link>
          </m.div>
        </div>
      </div>
    </section>
  );
}
