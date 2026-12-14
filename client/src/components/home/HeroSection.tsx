/**
 * HeroSection — LCP-optimised
 *
 * Rules:
 * 1. h1 is NEVER hidden (no opacity:0). CSS animates it on first paint.
 * 2. The backdrop <img> has fetchpriority="high" and no animation.
 * 3. Framer Motion is only used for elements BELOW the h1 (chip, actions).
 * 4. API calls (branches, inventory) are fire-and-forget — the page renders
 *    with static fallbacks immediately; data fills in asynchronously.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useBranches, useBranchToday } from '@/hooks/useBranches';
import { formatLondonTime, getLondonTimeParts } from '@/lib/londonTime';
import type { InventoryItem, Branch } from '@/types/api';

const BACKDROP     = '/images/hero-backdrop.webp';
const FLOAT_SRC    = '/images/hero-croissant.webp';
const FLOAT_SRCSET = '/images/hero-croissant-480.webp 480w, /images/hero-croissant.webp 817w';

/** Live chip — static content renders immediately; API data fills in later */
function LiveChip({ branch }: { branch: Branch | undefined }) {
  const { data: inventory = [] } = useBranchToday(branch?.slug ?? '');
  const available = (inventory as InventoryItem[]).filter(
    (i) => !i.sold_out_at && i.qty_left > 0
  );
  const item = available[0];

  const name      = item?.products?.name  ?? 'Butter croissant';
  const image     = item?.products?.image_url ?? FLOAT_SRC;
  const slug      = item?.products?.slug  ?? 'butter-croissant';
  const price     = item?.products?.price ?? 3.20;
  const readyTime = item?.ready_at ? formatLondonTime(new Date(item.ready_at)) : '6:40';
  const badge     = item ? (item.qty_left <= 5 ? 'Last few' : 'Just out') : 'Fresh today';

  return (
    <div className="hero-chip">
      <Link to={`/menu/${slug}`} className="hero-chip__link">
        <img src={image} alt="" width={64} height={64} loading="lazy" decoding="async"
          className="hero-chip__image" onError={(e) => { e.currentTarget.src = FLOAT_SRC; }} />
        <span className="hero-chip__copy">
          <span className="hero-chip__badge">{badge}</span>
          <strong>{name}</strong>
          <small>out of the oven {readyTime} · £{price.toFixed(2)}</small>
        </span>
      </Link>
    </div>
  );
}

function StatusPill({ branch }: { branch: Branch | undefined }) {
  if (!branch) return <span className="hero-status">Open daily · 7 am to 6 pm</span>;
  const { hour, minute } = getLondonTimeParts(new Date());
  const [oh, om] = branch.opens_at.split(':').map(Number);
  const [ch, cm] = branch.closes_at.split(':').map(Number);
  const mins = hour * 60 + minute;
  const open = mins >= oh * 60 + om && mins < ch * 60 + cm;
  const hhmm = (h: number, m: number) =>
    `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
  return (
    <span className="hero-status">
      <span className={`hero-status__dot ${open ? 'hero-status__dot--open' : ''}`} aria-hidden />
      {open ? `Open now · until ${hhmm(ch, cm)}` : `Opens at ${hhmm(oh, om)}`}
    </span>
  );
}

export default function HeroSection() {
  const { data: branches = [] } = useBranches();
  const featured = (branches as Branch[])[0];
  const reduced = useReducedMotion();

  // Alternate headline every 20 s — but start with static text so LCP is instant
  const [phase, setPhase] = useState<0 | 1>(0);
  const lines = phase === 0 ? ['Baked', 'at five.'] : ['Gone', 'by noon.'];

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(
      () => setPhase((p) => (p === 0 ? 1 : 0)),
      20_000
    );
    return () => window.clearInterval(id);
  }, [reduced]);

  return (
    <section className="hero">
      {/* ── Backdrop — plain <img>, no JS animation, no transform
           This is the LCP element. Preloaded in <head>, paints immediately. ── */}
      <img
        src={BACKDROP}
        alt="Inside the bakery, early morning"
        width={900} height={600}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="hero__backdrop"
      />
      <div className="hero__veil" aria-hidden />

      {/* ── Floating pastry — CSS keyframe (hero__float-anim) for first paint;
           motion only adds the gentle bob loop, which is not LCP-critical. ── */}
      <img
        src={FLOAT_SRC}
        srcSet={FLOAT_SRCSET}
        sizes="(max-width: 480px) 70vw, (max-width: 900px) 40vw, 817px"
        alt="" aria-hidden="true"
        width={817} height={866}
        loading="eager"
        fetchPriority="low"
        decoding="async"
        className="hero-float hero__float-anim"
        style={{ width: 'clamp(16rem, 28vw, 23rem)' }}
      />

      {/* ── Live chip — static fallback visible on first paint ── */}
      <LiveChip branch={featured} />

      {/* ── Main content ── */}
      <div className="hero__content">
        {/*
          THE CRITICAL FIX:
          h1 uses CSS classes for visibility. It is NEVER hidden by JS.
          CSS animation (hero-word-in) runs the reveal on first paint.
          Framer Motion is NOT used here — that avoids the FM evaluation
          blocking the LCP.
        */}
        <h1 className="hero__title" aria-label={lines.join(' ')}>
          <span
            key={lines[0]}
            className={`hero__word hero__word-anim hero__word-anim--0`}
          >
            {lines[0]}
          </span>
          <span
            key={lines[1]}
            className={`hero__word hero__word-anim hero__word-anim--1`}
          >
            {lines[1]}
          </span>
        </h1>

        <div className="hero__footer">
          <div className="hero__message">
            <p className="hero__eyebrow">
              <StatusPill branch={featured} />
            </p>
            <p className="hero__sub">
              A small bakery and coffee shop. Everything is baked here before
              sunrise and poured to order until the shelves are empty.
            </p>
          </div>

          {/* CTAs — Framer Motion is fine here (below LCP) */}
          <motion.div
            className="hero__actions"
            initial={{ opacity: 1, y: reduced ? 0 : 20 }}
            animate={{ y: 0 }}
            transition={{ delay: 0.6, duration: 0.5, ease: [0.19, 1, 0.22, 1] }}
          >
            <Link to="/order" className="hero__cta hero__cta--primary">
              Pre-order <span aria-hidden>→</span>
            </Link>
            <Link to="/menu" className="hero__cta hero__cta--outline">
              See the menu
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
