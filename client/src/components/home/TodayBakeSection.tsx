import { useState, useEffect, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { motion as m, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useBranches, useBranchToday } from '@/hooks/useBranches';
import { formatLondonTime, getLondonTimeParts, londonDateAtTime } from '@/lib/londonTime';
import type { InventoryItem, Branch } from '@/types/api';

const START_HOUR = 5;
const END_HOUR   = 12;
const TOTAL_MINS = (END_HOUR - START_HOUR) * 60;
const STEP       = 5;

// ── DEMO items ───────────────────────────────────────────────
// Cut-out photos from pngimg.com (transparent PNG), saved once as
// small local WebP files in /images/bake so the section stays light.
// The food floats directly on the page — no white box behind it.
const DEMO_INVENTORY: InventoryItem[] = [
  {
    id: 'd1', branch_id: 'demo', product_id: 'p1',
    date: new Date().toISOString().split('T')[0],
    qty_baked: 12, qty_left: 3,
    ready_at: new Date(new Date().setHours(5, 50, 0, 0)).toISOString(),
    sold_out_at: new Date(new Date().setHours(8, 30, 0, 0)).toISOString(),
    products: {
      id: 'p1', name: 'Country sourdough', slug: 'country-sourdough', price: 6.50,
      image_url: '/images/bake/sourdough.webp',
      allergens: ['gluten'], tags: [], is_vegan: false,
    },
  },
  {
    id: 'd2', branch_id: 'demo', product_id: 'p2',
    date: new Date().toISOString().split('T')[0],
    qty_baked: 40, qty_left: 24,
    ready_at: new Date(new Date().setHours(6, 40, 0, 0)).toISOString(),
    sold_out_at: null,
    products: {
      id: 'p2', name: 'Butter croissant', slug: 'butter-croissant', price: 3.20,
      image_url: '/images/bake/croissant.webp',
      allergens: ['gluten', 'dairy', 'eggs'], tags: [], is_vegan: false,
    },
  },
  {
    id: 'd3', branch_id: 'demo', product_id: 'p3',
    date: new Date().toISOString().split('T')[0],
    qty_baked: 20, qty_left: 8,
    ready_at: new Date(new Date().setHours(7, 10, 0, 0)).toISOString(),
    sold_out_at: null,
    products: {
      id: 'p3', name: 'Cardamom bun', slug: 'cardamom-morning-bun', price: 3.50,
      image_url: '/images/bake/bun.webp',
      allergens: ['gluten', 'dairy', 'eggs'], tags: [], is_vegan: false,
    },
  },
  {
    id: 'd4', branch_id: 'demo', product_id: 'p4',
    date: new Date().toISOString().split('T')[0],
    qty_baked: 24, qty_left: 6,
    ready_at: new Date(new Date().setHours(8, 20, 0, 0)).toISOString(),
    sold_out_at: null,
    products: {
      id: 'p4', name: 'Sea salt cookie', slug: 'choc-chip-cookie', price: 2.80,
      image_url: '/images/bake/cookie.webp',
      allergens: ['gluten', 'dairy', 'eggs'], tags: [], is_vegan: false,
    },
  },
  {
    id: 'd5', branch_id: 'demo', product_id: 'p5',
    date: new Date().toISOString().split('T')[0],
    qty_baked: 10, qty_left: 4,
    ready_at: new Date(new Date().setHours(8, 45, 0, 0)).toISOString(),
    sold_out_at: null,
    products: {
      id: 'p5', name: 'Lemon meringue tart', slug: 'lemon-elderflower', price: 5.50,
      image_url: '/images/bake/tart.webp',
      allergens: ['gluten', 'dairy', 'eggs'], tags: [], is_vegan: false,
    },
  },
  {
    id: 'd6', branch_id: 'demo', product_id: 'p6',
    date: new Date().toISOString().split('T')[0],
    qty_baked: 8, qty_left: 2,
    ready_at: new Date(new Date().setHours(9, 0, 0, 0)).toISOString(),
    sold_out_at: null,
    products: {
      id: 'p6', name: 'Strawberry layer cake', slug: 'victoria-sponge-celebration', price: 6.80,
      image_url: '/images/bake/cake.webp',
      allergens: ['gluten', 'dairy', 'eggs'], tags: [], is_vegan: false,
    },
  },
];

// Live stock photos are ordinary pictures with a background. The shelf
// shows a cut-out instead, so every product floats on the page.
const CUTOUT_BY_SLUG: Record<string, string> = {
  'country-sourdough': '/images/bake/sourdough.webp',
  'seeded-rye': '/images/bake/rye.webp',
  'focaccia-rosmarino': '/images/bake/focaccia.webp',
  'butter-croissant': '/images/bake/croissant.webp',
  'pain-au-chocolat': '/images/bake/chocolate.webp',
  'almond-croissant': '/images/bake/almond.webp',
  'choc-chip-cookie': '/images/bake/cookie.webp',
  'cardamom-morning-bun': '/images/bake/bun.webp',
  'lemon-elderflower': '/images/bake/tart.webp',
  'victoria-sponge-celebration': '/images/bake/cake.webp',
};

const CUTOUT_ORDER = [
  '/images/bake/sourdough.webp',
  '/images/bake/croissant.webp',
  '/images/bake/bun.webp',
  '/images/bake/cookie.webp',
  '/images/bake/tart.webp',
  '/images/bake/cake.webp',
  '/images/bake/rye.webp',
  '/images/bake/focaccia.webp',
  '/images/bake/chocolate.webp',
  '/images/bake/almond.webp',
];

/** Cut-out photo for an item: matched by slug, else by position. */
function cutoutFor(item: InventoryItem, index: number): string {
  const slug = item.products?.slug ?? '';
  return CUTOUT_BY_SLUG[slug] ?? CUTOUT_ORDER[index % CUTOUT_ORDER.length]!;
}

/** Order position: bread and pastries first, the desserts last. */
function cutoutRank(item: InventoryItem): number {
  const path = CUTOUT_BY_SLUG[item.products?.slug ?? ''];
  const rank = path ? CUTOUT_ORDER.indexOf(path) : -1;
  return rank === -1 ? CUTOUT_ORDER.length : rank;
}

function minsToLabel(mins: number) {
  const h = Math.floor(mins / 60) + START_HOUR;
  const m2 = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m2).padStart(2, '0')}`;
}

function isAvailableAt(item: InventoryItem, selectedMins: number): 'available' | 'not-ready' | 'sold-out' {
  const selectedTs = londonDateAtTime(
    START_HOUR + Math.floor(selectedMins / 60),
    selectedMins % 60
  );
  if (item.sold_out_at && new Date(item.sold_out_at) <= selectedTs) return 'sold-out';
  if (item.ready_at   && new Date(item.ready_at)    > selectedTs)  return 'not-ready';
  return 'available';
}

const COUNT_WORDS = ['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'];

// The gold line starts a little above the shelf so the circle sits
// clear of the price cards, like the reference.
const LINE_LIFT = 56;

// ── Timeline slider component ─────────────────────────────────
function TimelineSlider({
  value,
  onChange,
  shelfHeight,
}: {
  value: number;
  onChange: (v: number) => void;
  shelfHeight: number;
}) {
  const trackRef = useRef<HTMLDivElement>(null);

  function posToMins(clientX: number): number {
    if (!trackRef.current) return 0;
    const { left, width } = trackRef.current.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - left) / width));
    return Math.round((pct * TOTAL_MINS) / STEP) * STEP;
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) onChange(posToMins(e.clientX));
  }
  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    onChange(posToMins(e.clientX));
  }
  function handlePointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  }
  function handleKeyDown(e: ReactKeyboardEvent) {
    if (e.key === 'ArrowRight') onChange(Math.min(TOTAL_MINS, value + STEP));
    if (e.key === 'ArrowLeft')  onChange(Math.max(0, value - STEP));
  }

  const pct = (value / TOTAL_MINS) * 100;
  const hourCount = END_HOUR - START_HOUR + 1;
  const selectedLabel = minsToLabel(value);

  // Ticks at every hour + "open" label at 07:00
  const ticks = Array.from({ length: hourCount }, (_, i) => ({
    label: `${String(START_HOUR + i).padStart(2, '0')}:00`,
    pct: (i / (hourCount - 1)) * 100,
    isOpen: (START_HOUR + i) === 7,
    // Narrow screens print only every other hour, so labels do not collide
    minor: i % 2 === 1,
  }));

  return (
    <div
      ref={trackRef}
      className="bake-track"
      style={{ touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role="slider"
      aria-label="Choose arrival time"
      aria-valuemin={0}
      aria-valuemax={TOTAL_MINS}
      aria-valuenow={value}
      aria-valuetext={selectedLabel}
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {/* Horizontal line */}
      <div className="bake-track__line" />

      {/* Cursor: gold circle at the top of the line, line runs down to the axis */}
      <div className="bake-track__cursor" style={{ left: `${pct}%` }}>
        <div className="bake-track__vline" style={{ height: `${shelfHeight + LINE_LIFT}px` }} />
        <m.div
          className="bake-track__thumb"
          style={{ top: `${-(shelfHeight + LINE_LIFT)}px` }}
          whileHover={{ scale: 1.2 }}
          whileTap={{ scale: 0.9 }}
        />
      </div>

      {/* Hour ticks */}
      {ticks.map((tick) => (
        <div
          key={tick.label}
          className={`bake-track__tick ${tick.isOpen ? 'bake-track__tick--open' : ''} ${tick.minor ? 'bake-track__tick--minor' : ''}`}
          style={{ left: `${tick.pct}%` }}
        >
          <span className="bake-track__tick-label">
            {tick.label}{tick.isOpen ? ' open' : ''}
          </span>
        </div>
      ))}

      {/* Dark drag pill below the axis — kept inside the track at the ends */}
      <div
        className="bake-track__pill"
        style={{ left: `clamp(5.5rem, ${pct}%, calc(100% - 5.5rem))` }}
      >
        You come at {selectedLabel} · drag
      </div>
    </div>
  );
}

// ── Main section ──────────────────────────────────────────────
export default function TodayBakeSection() {
  const { data: branches = [], isLoading: branchesLoading, isError: branchesError, refetch: refetchBranches } = useBranches();
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [sliderMins, setSliderMins] = useState(() => {
    const { hour, minute } = getLondonTimeParts(new Date());
    const mins = (hour - START_HOUR) * 60 + minute;
    return Math.max(0, Math.min(TOTAL_MINS, Math.round(mins / STEP) * STEP));
  });
  const shelfRef = useRef<HTMLDivElement>(null);
  const [shelfHeight, setShelfHeight] = useState(320);

  useEffect(() => {
    if (branches.length > 0 && !selectedBranch) setSelectedBranch(branches[0]);
  }, [branches, selectedBranch]);

  // Measure shelf height so vertical line reaches exactly to the gold thumb
  useEffect(() => {
    if (!shelfRef.current) return;
    const ro = new ResizeObserver(() => {
      if (shelfRef.current) setShelfHeight(shelfRef.current.offsetHeight);
    });
    ro.observe(shelfRef.current);
    return () => ro.disconnect();
  }, []);

  const branchSlug = selectedBranch?.slug ?? '';
  const { data: rawInventory = [], isLoading: invLoading, refetch: refetchInv } = useBranchToday(branchSlug);
  const isLoading = branchesLoading || (!!branches.length && !selectedBranch) || invLoading;

  // Use real data when available, demo otherwise
  const inventory: InventoryItem[] = !invLoading && rawInventory.length > 0
    ? (rawInventory as InventoryItem[])
    : !invLoading ? DEMO_INVENTORY : [];
  const isDemo = inventory === DEMO_INVENTORY;

  // Six products on the shelf, like the reference: bread and pastries
  // first, the tart and the cake last.
  const shelfItems = [...inventory].sort((a, b) => cutoutRank(a) - cutoutRank(b)).slice(0, 6);

  const hardError = branchesError && branches.length === 0
    ? "We couldn't load today's bake. Please try again."
    : null;

  const selectedLabel = minsToLabel(sliderMins);
  const availableNow  = shelfItems.filter(i => isAvailableAt(i, sliderMins) === 'available');
  const bakedToday    = inventory.reduce((t, i) => t + i.qty_baked, 0);
  const firstReady    = inventory.map(i => i.ready_at).filter((t): t is string => !!t).sort()[0];

  const countWord = COUNT_WORDS[Math.min(availableNow.length, 10)] ?? String(availableNow.length);
  const countPhrase = availableNow.length === 0
    ? 'None left.'
    : availableNow.length === 1
      ? 'One is left.'
      : `${countWord} are left.`;

  function retryAll() {
    if (branchesError || branches.length === 0) void refetchBranches();
    else void refetchInv();
  }

  return (
    <section id="todays-bake" className="bake-section">
      <div className="bake-wrap">

        {/* ── Top row ── */}
        <div className="bake-top">
          {/* Left: eyebrow + headline */}
          <div>
            <div className="bake-eyebrow-pill">
              <span className="bake-eyebrow-dot" aria-hidden />
              05:40 — Today's bake
            </div>

            <h2 className="bake-headline">
              {/* Line 1: "Come at 09:30." — time animates when dragged */}
              <span className="bake-headline__line1">
                Come at{' '}
                <m.span
                  key={selectedLabel}
                  initial={{ opacity: 0.3, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="bake-headline__time tabular-nums"
                >
                  {selectedLabel}.
                </m.span>
              </span>

              {/* Line 2: "Five are left." — gold, yellow marker bar beneath */}
              {!isLoading && (
                <m.span
                  key={countPhrase}
                  initial={{ opacity: 0.3, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: 0.05 }}
                  className="bake-headline__line2"
                >
                  {isLoading ? '…' : countPhrase}
                </m.span>
              )}
            </h2>
          </div>

          {/* Right: description + button + meta */}
          <div className="bake-right">
            <p className="bake-desc">
              One bake a day. Drag the line to the time you will come by and see what is still on the counter.
            </p>
            <Link to="/menu" className="bake-menu-btn">
              See the full menu <span aria-hidden>→</span>
            </Link>
            {!isLoading && bakedToday > 0 && (
              <p className="bake-meta">
                <span className="bake-meta-dot" aria-hidden />
                {bakedToday} baked today
                {firstReady && ` · baked ${formatLondonTime(new Date(firstReady))}`}
              </p>
            )}
          </div>
        </div>

        {/* Branch switcher — only when real data */}
        {!isDemo && branches.length > 1 && (
          <div className="bake-branches" role="group" aria-label="Branch">
            {(branches as Branch[]).map(b => (
              <button
                key={b.id}
                onClick={() => setSelectedBranch(b)}
                className={`bake-branch-btn ${selectedBranch?.id === b.id ? 'bake-branch-btn--on' : ''}`}
                aria-pressed={selectedBranch?.id === b.id}
              >
                {b.name.replace('Golden Crust – ', '')}
              </button>
            ))}
          </div>
        )}

        {/* Live stock is down: keep the sample shelf on screen and say so */}
        {hardError && (
          <p className="bake-notice">
            {hardError}{' '}
            <button type="button" className="bake-notice__retry" onClick={retryAll}>
              Try again
            </button>
          </p>
        )}

        <div className="bake-stage">

            {/* ── Product shelf ── */}
            <div ref={shelfRef} className="bake-shelf" aria-live="polite">
              {isLoading && inventory.length === 0
                ? Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="bake-item">
                      <div className="bake-card" style={{ opacity: 0.4 }}>
                        <span className="bake-card__name" style={{ background: 'var(--color-cream-200)', height: '0.7rem', display: 'block', borderRadius: 4 }} />
                        <span className="bake-card__price" style={{ background: 'var(--color-cream-200)', height: '0.8rem', display: 'block', borderRadius: 4, marginTop: '0.3rem', width: '60%' }} />
                      </div>
                      <div className="bake-item__photo-wrap">
                        <div className="bake-item__photo--placeholder" />
                      </div>
                    </div>
                  ))
                : shelfItems.map((item, idx) => {
                    const status   = isAvailableAt(item, sliderMins);
                    const readyFmt = item.ready_at    ? formatLondonTime(new Date(item.ready_at))    : null;
                    const goneFmt  = item.sold_out_at ? formatLondonTime(new Date(item.sold_out_at)) : null;
                    const sold     = status === 'sold-out';
                    const waiting  = status === 'not-ready';

                    return (
                      <m.div
                        key={item.id}
                        className={`bake-item ${sold ? 'bake-item--sold' : ''} ${waiting ? 'bake-item--waiting' : ''}`}
                        initial={{ opacity: 0, y: 34, scale: 0.92 }}
                        whileInView={{ opacity: sold ? 0.42 : 1, y: 0, scale: 1 }}
                        whileHover={sold ? undefined : { y: -12, scale: 1.04 }}
                        viewport={{ once: true }}
                        transition={{ delay: idx * 0.09, type: 'spring', stiffness: 220, damping: 22 }}
                      >
                        {/* Price notecard above photo */}
                        <div className="bake-card">
                          <span className="bake-card__name">{item.products?.name ?? '—'}</span>
                          <span className="bake-card__price">
                            {waiting && readyFmt
                              ? `In the oven · out ${readyFmt}`
                              : <>£{item.products?.price.toFixed(2)}{readyFmt ? ` · out ${readyFmt}` : ''}</>}
                          </span>
                        </div>

                        {/* Photo — transparent PNG floating on page */}
                        <div className="bake-item__photo-wrap">
                          <Link
                            to={item.products ? `/menu/${item.products.slug}` : '#'}
                            tabIndex={sold ? -1 : 0}
                            aria-label={item.products?.name}
                          >
                            <img
                              src={cutoutFor(item, idx)}
                              alt={item.products?.name ?? 'Bakery item'}
                              className="bake-item__photo"
                              loading="lazy"
                              width={220}
                              height={180}
                            />
                          </Link>

                          {/* GONE stamp */}
                          <AnimatePresence>
                            {sold && goneFmt && (
                              <m.div
                                key="gone"
                                className="bake-item__gone"
                                initial={{ opacity: 0, scale: 0.65, rotate: -18 }}
                                animate={{ opacity: 1, scale: 1, rotate: -10 }}
                                exit={{ opacity: 0, scale: 0.65 }}
                                transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                              >
                                GONE {goneFmt}
                              </m.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </m.div>
                    );
                  })
              }
            </div>

            {/* ── Timeline slider ── */}
          <TimelineSlider
            value={sliderMins}
            onChange={setSliderMins}
            shelfHeight={shelfHeight}
          />
        </div>
      </div>
    </section>
  );
}
