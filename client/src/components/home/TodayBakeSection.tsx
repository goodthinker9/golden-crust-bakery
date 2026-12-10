import { useState, useEffect, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { motion as m, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useBranches, useBranchToday } from '@/hooks/useBranches';
import { Skeleton } from '@/components/ui/Skeleton';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import { formatLondonTime, getLondonTimeParts, londonDateAtTime } from '@/lib/londonTime';
import type { InventoryItem, Branch } from '@/types/api';

const START_HOUR = 5;
const END_HOUR   = 12;
const TOTAL_MINS = (END_HOUR - START_HOUR) * 60;
const STEP       = 5;

function minsToLabel(mins: number) {
  const h = Math.floor(mins / 60) + START_HOUR;
  const m2 = mins % 60;
  return `${String(h).padStart(2,'0')}:${String(m2).padStart(2,'0')}`;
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

/** The draggable vertical line + gold circle thumb */
function TimelineSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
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

  return (
    <div ref={trackRef} className="bake-track"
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
      aria-valuetext={minsToLabel(value)}
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      {/* Dotted track line */}
      <div className="bake-track__line" />

      {/* Hour tick marks + labels */}
      {Array.from({ length: hourCount }).map((_, i) => (
        <div key={i} className="bake-track__tick" style={{ left: `${(i / (hourCount - 1)) * 100}%` }}>
          <span className="bake-track__tick-label">
            {String(START_HOUR + i).padStart(2, '0')}:00
          </span>
        </div>
      ))}

      {/* Draggable gold thumb */}
      <m.div
        className="bake-track__thumb"
        style={{ left: `${pct}%` }}
        whileHover={{ scale: 1.18 }}
        whileTap={{ scale: 0.9 }}
      >
        <span className="bake-track__thumb-label">{minsToLabel(value)}</span>
      </m.div>
    </div>
  );
}

export default function TodayBakeSection() {
  const { data: branches = [], isLoading: branchesLoading, isError: branchesError, refetch: refetchBranches } = useBranches();
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [sliderMins, setSliderMins] = useState(() => {
    const { hour, minute } = getLondonTimeParts(new Date());
    const mins = (hour - START_HOUR) * 60 + minute;
    return Math.max(0, Math.min(TOTAL_MINS, Math.round(mins / STEP) * STEP));
  });

  useEffect(() => {
    if (branches.length > 0 && !selectedBranch) setSelectedBranch(branches[0]);
  }, [branches, selectedBranch]);

  const branchSlug = selectedBranch?.slug ?? '';
  const { data: inventory = [], isLoading: invLoading, isError: invError, refetch: refetchInv } = useBranchToday(branchSlug);
  const isLoading = branchesLoading || (!!branches.length && !selectedBranch) || invLoading;

  const noData = branchesError || invError
    ? "We couldn't load today's bake."
    : !branchesLoading && !branchesError && branches.length === 0
      ? 'No bakery locations found.'
      : !!selectedBranch && !invLoading && !invError && inventory.length === 0
        ? "Today's bake hasn't been published yet."
        : null;

  const selectedLabel = minsToLabel(sliderMins);
  const availableNow  = inventory.filter(i => isAvailableAt(i, sliderMins) === 'available');
  const bakedToday    = inventory.reduce((t, i) => t + i.qty_baked, 0);
  const firstReady    = inventory.map(i => i.ready_at).filter((t): t is string => !!t).sort()[0];

  function retryAll() {
    if (branchesError || branches.length === 0) void refetchBranches();
    else void refetchInv();
  }

  return (
    <section id="todays-bake" className="bake-section">
      <div className="bake-wrap">

        {/* ── Top row: headline left, description right ── */}
        <div className="bake-top">
          {/* Left */}
          <div className="bake-left">
            <div className="bake-eyebrow-pill">
              <span className="bake-eyebrow-dot" aria-hidden />
              05:40 — Today's bake
            </div>

            <h2 className="bake-headline">
              Come at{' '}
              <m.span
                key={selectedLabel}
                initial={{ opacity: 0.3, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="bake-headline__time tabular-nums"
              >
                {selectedLabel}.
              </m.span>
              <br />
              <m.span
                key={availableNow.length + '-' + selectedLabel}
                initial={{ opacity: 0.3, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: 0.04 }}
                className="bake-headline__count"
              >
                {isLoading ? '…' : noData ? '' : (
                  <>
                    {availableNow.length === 0
                      ? 'Nothing left.'
                      : availableNow.length === 1
                        ? 'One is left.'
                        : `${['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'][Math.min(availableNow.length,10)] ?? availableNow.length} are left.`
                    }
                  </>
                )}
              </m.span>
            </h2>
          </div>

          {/* Right */}
          <div className="bake-right">
            <p className="bake-desc">
              One bake a day. Drag the line to the time you will come by and see what is still on the counter.
            </p>
            <Link to="/menu" className="bake-menu-btn">
              See the full menu <span aria-hidden>→</span>
            </Link>
            {!noData && !isLoading && bakedToday > 0 && (
              <p className="bake-meta">
                <span className="bake-meta-dot" aria-hidden />
                {bakedToday} baked today
                {firstReady && ` · baked ${formatLondonTime(new Date(firstReady))}`}
              </p>
            )}
          </div>
        </div>

        {/* Branch switcher */}
        {!noData && branches.length > 1 && (
          <div className="bake-branches" role="group" aria-label="Branch">
            {(branches as Branch[]).map(b => (
              <button key={b.id}
                onClick={() => setSelectedBranch(b)}
                className={`bake-branch-btn ${selectedBranch?.id === b.id ? 'bake-branch-btn--on' : ''}`}
                aria-pressed={selectedBranch?.id === b.id}
              >
                {b.name.replace('Golden Crust – ','')}
              </button>
            ))}
          </div>
        )}

        {noData ? (
          <HomeDataNotice message={noData} onRetry={retryAll} />
        ) : (
          <div className="bake-stage">

            {/* Horizontal product shelf — BELOW the headline, ABOVE the slider */}
            <div className="bake-shelf" aria-live="polite">
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="bake-item bake-item--skeleton">
                      <Skeleton className="bake-item__photo" />
                      <Skeleton className="h-3 w-20 mt-2" />
                    </div>
                  ))
                : (inventory as InventoryItem[]).map((item, idx) => {
                    const status   = isAvailableAt(item, sliderMins);
                    const readyFmt = item.ready_at    ? formatLondonTime(new Date(item.ready_at))    : null;
                    const goneFmt  = item.sold_out_at ? formatLondonTime(new Date(item.sold_out_at)) : null;
                    const sold     = status === 'sold-out';

                    return (
                      <m.div
                        key={item.id}
                        className={`bake-item ${sold ? 'bake-item--sold' : ''}`}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: idx * 0.07, duration: 0.4 }}
                      >
                        {/* Price notecard — floats above photo */}
                        <div className="bake-card">
                          <p className="bake-card__name">{item.products?.name ?? '—'}</p>
                          <p className="bake-card__price">
                            £{item.products?.price.toFixed(2)} · out {readyFmt ?? '—'}
                          </p>
                        </div>

                        {/* Product photo */}
                        <Link
                          to={item.products ? `/menu/${item.products.slug}` : '#'}
                          className="bake-item__photo-wrap"
                          tabIndex={sold ? -1 : 0}
                          aria-label={item.products?.name}
                        >
                          {item.products?.image_url ? (
                            <img
                              src={item.products.image_url}
                              alt={item.products.name}
                              className="bake-item__photo"
                              loading="lazy"
                              width={220}
                              height={160}
                            />
                          ) : (
                            <div className="bake-item__photo bake-item__photo--placeholder" />
                          )}

                          {/* "GONE HH:MM" stamp — appears when sold out at selected time */}
                          <AnimatePresence>
                            {sold && goneFmt && (
                              <m.div
                                key="gone"
                                className="bake-item__gone"
                                initial={{ opacity: 0, scale: 0.7, rotate: -10 }}
                                animate={{ opacity: 1, scale: 1, rotate: -8 }}
                                exit={{ opacity: 0, scale: 0.7 }}
                                transition={{ duration: 0.3 }}
                              >
                                GONE {goneFmt}
                              </m.div>
                            )}
                          </AnimatePresence>
                        </Link>
                      </m.div>
                    );
                  })
              }
            </div>

            {/* Timeline slider — the draggable vertical gold line */}
            <TimelineSlider value={sliderMins} onChange={setSliderMins} />

          </div>
        )}
      </div>
    </section>
  );
}
