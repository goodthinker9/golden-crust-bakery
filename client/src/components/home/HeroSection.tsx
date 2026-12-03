import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useBranches, useBranchToday } from '@/hooks/useBranches';
import { formatLondonTime, getLondonTimeParts } from '@/lib/londonTime';
import type { InventoryItem, Branch } from '@/types/api';

// Own photography (Unsplash) — backdrop + two floating products
const BACKDROP = 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=2400&q=85';
const FLOAT_TOP = 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=640&q=85';
const FLOAT_BOTTOM = 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=640&q=85';

/** Floating product photo — soft organic blob shape with shadow */
function FloatingPhoto({
  src,
  alt,
  size,
  top,
  right,
  delay,
}: {
  src: string;
  alt: string;
  size: string;
  top: string;
  right: string;
  delay: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.img
      src={src}
      alt={alt}
      className="hero-float"
      style={{ width: size, top, right }}
      initial={{ opacity: 0, scale: 0.75, rotate: -12, y: 0 }}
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
  if (!item?.products) return null;

  const readyTime = item.ready_at ? formatLondonTime(new Date(item.ready_at)) : null;
  const isLow = item.qty_left <= 5;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, rotate: 6 }}
      animate={{ opacity: 1, y: 0, rotate: 2 }}
      transition={{ delay: 1.05, duration: 0.55, ease: [0.19, 1, 0.22, 1] }}
      className="hero-chip"
    >
      <Link to={`/menu/${item.products.slug}`} className="hero-chip__link">
        <img src={item.products.image_url ?? FLOAT_TOP} alt="" className="hero-chip__image" />
        <span className="hero-chip__copy">
          <span className="hero-chip__badge">{isLow ? 'Last few' : 'Just out'}</span>
          <strong>{item.products.name}</strong>
          <small>
            out of the oven {readyTime ?? 'now'} · £{item.products.price.toFixed(2)}
          </small>
        </span>
      </Link>
    </motion.div>
  );
}

function branchStatusPill(branch: Branch | undefined) {
  if (!branch) return null;
  const { hour, minute } = getLondonTimeParts(new Date());
  const [oh, om] = branch.opens_at.split(':').map(Number);
  const [ch, cm] = branch.closes_at.split(':').map(Number);
  const mins = hour * 60 + minute;
  const open = mins >= oh * 60 + om && mins < ch * 60 + cm;
  const hhmm = (t: number) => `${Math.floor(t / 60)}${t % 60 ? `.${String(t % 60).padStart(2, '0')}` : ''}`;
  return (
    <span className="hero-status">
      <span className={`hero-status__dot ${open ? 'hero-status__dot--open' : ''}`} aria-hidden />
      {open
        ? `Open now · until ${hhmm(ch * 60 + cm)} pm`.replace('.00', '')
        : `Open daily · ${hhmm(oh * 60 + om)} am to ${hhmm(ch * 60 + cm)} pm`}
    </span>
  );
}

export default function HeroSection() {
  const { data: branches = [] } = useBranches();
  const featured = (branches as Branch[])[0];

  return (
    <section className="hero">
      {/* Backdrop photo */}
      <motion.img
        src={BACKDROP}
        alt="Inside the bakery, early morning"
        className="hero__backdrop"
        initial={{ opacity: 0, scale: 1.05 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.6, ease: [0.19, 1, 0.22, 1] }}
      />
      <div className="hero__veil" aria-hidden />

      {/* Floating product photos — right side, layered behind/around headline */}
      <FloatingPhoto src={FLOAT_TOP} alt="" size="clamp(9rem, 20vw, 16rem)" top="16%" right="6%" delay={0.5} />
      <FloatingPhoto src={FLOAT_BOTTOM} alt="" size="clamp(7rem, 15vw, 11rem)" top="58%" right="20%" delay={0.75} />

      {/* Live chip anchored to the headline block */}
      <LiveChip slug={featured?.slug ?? 'marylebone'} />

      <div className="hero__content">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
          className="hero__eyebrow"
        >
          {branchStatusPill(featured) ?? 'Open daily · 7 am to 6 pm'}
        </motion.p>

        <h1 className="hero__title" aria-label="Baked at five. Gone by noon.">
          <motion.span
            className="hero__word"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.7, ease: [0.19, 1, 0.22, 1] }}
          >
            Baked
          </motion.span>
          <motion.span
            className="hero__word hero__word--ghost"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.7, ease: [0.19, 1, 0.22, 1] }}
          >
            Gone
          </motion.span>
          <motion.span
            className="hero__word"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.55, duration: 0.7, ease: [0.19, 1, 0.22, 1] }}
          >
            at five.
          </motion.span>
          <motion.span
            className="hero__word hero__word--ghost"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.7, ease: [0.19, 1, 0.22, 1] }}
          >
            by noon.
          </motion.span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.85, duration: 0.5 }}
          className="hero__sub"
        >
          A small bakery and coffee shop. Everything is baked here before
          sunrise and poured to order until the shelves are empty.
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1, duration: 0.5 }}
          className="hero__caption"
        >
          05:00 · just out · gone by noon
        </motion.p>

        <motion.div
          className="hero__actions"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.15, duration: 0.45 }}
        >
          <Link to="/order" className="hero__cta hero__cta--primary">
            Pre-order <span aria-hidden>→</span>
          </Link>
          <Link to="/menu" className="hero__cta hero__cta--outline">
            See the menu
          </Link>
        </motion.div>
      </div>

      {/* Bite stamp — playful rotated badge */}
      <motion.button
        type="button"
        className="hero__bite"
        initial={{ opacity: 0, rotate: -20, scale: 0.6 }}
        animate={{ opacity: 1, rotate: -10, scale: 1 }}
        transition={{ delay: 1.5, duration: 0.5, ease: [0.19, 1, 0.22, 1] }}
        whileHover={{ rotate: -2, scale: 1.08 }}
        aria-label="One bite of the morning"
        title="One bite of the morning"
        onClick={() => document.getElementById('todays-bake')?.scrollIntoView({ behavior: 'smooth' })}
      >
        Bite
      </motion.button>
    </section>
  );
}
