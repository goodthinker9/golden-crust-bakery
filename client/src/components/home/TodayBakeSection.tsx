import { useState, useEffect } from 'react';
import type { PointerEvent as ReactPointerEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { m } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useBranches, useBranchToday } from '@/hooks/useBranches';
import { Skeleton } from '@/components/ui/Skeleton';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import { formatLondonTime, getLondonTimeParts, londonDateAtTime } from '@/lib/londonTime';
import type { InventoryItem, Branch } from '@/types/api';

const START_HOUR = 5;    // 05:00
const END_HOUR   = 12;   // 12:00
const TOTAL_MINS = (END_HOUR - START_HOUR) * 60;
const STEP       = 5;

function minsToLabel(mins: number) {
  const h = Math.floor(mins / 60) + START_HOUR;
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function isAvailableAt(item: InventoryItem, selectedMins: number): 'available' | 'not-ready' | 'sold-out' {
  const selectedTs = londonDateAtTime(
    START_HOUR + Math.floor(selectedMins / 60),
    selectedMins % 60
  );

  if (item.sold_out_at && new Date(item.sold_out_at) <= selectedTs) return 'sold-out';
  if (item.ready_at && new Date(item.ready_at) > selectedTs) return 'not-ready';
  return 'available';
}

function TimeSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  function posToMins(clientX: number, track: HTMLDivElement): number {
    const { left, width } = track.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - left) / width));
    const raw = pct * TOTAL_MINS;
    return Math.round(raw / STEP) * STEP;
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      onChange(posToMins(e.clientX, e.currentTarget));
    }
  }

  function handlePointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    onChange(posToMins(e.clientX, e.currentTarget));
  }

  function handlePointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  function handleKeyDown(e: ReactKeyboardEvent) {
    if (e.key === 'ArrowRight') onChange(Math.min(TOTAL_MINS, value + STEP));
    if (e.key === 'ArrowLeft')  onChange(Math.max(0, value - STEP));
  }

  const pct = (value / TOTAL_MINS) * 100;

  return (
    <div className="relative w-full py-4">
      <div
        className="relative h-2 bg-cream-200 dark:bg-brown-700 rounded-full cursor-pointer"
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
        {/* Fill */}
        <div
          className="absolute left-0 top-0 h-2 bg-accent rounded-full transition-none"
          style={{ width: `${pct}%` }}
        />
        {/* Hour ticks */}
        {Array.from({ length: END_HOUR - START_HOUR + 1 }).map((_, i) => (
          <div
            key={i}
            className="absolute top-3 w-px h-2 bg-cream-200 dark:bg-brown-700"
            style={{ left: `${(i / (END_HOUR - START_HOUR)) * 100}%` }}
          />
        ))}
        {/* Thumb */}
        <m.div
          className="absolute top-1/2 -translate-y-1/2 w-6 h-6 bg-accent rounded-full border-2 border-background shadow-md cursor-grab active:cursor-grabbing"
          style={{ left: `calc(${pct}% - 12px)` }}
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 0.95 }}
        />
      </div>
      {/* Hour labels */}
      <div className="flex justify-between mt-4 px-0">
        {Array.from({ length: END_HOUR - START_HOUR + 1 }).map((_, i) => (
          <span key={i} className="text-xs text-text-muted tabular-nums">
            {String(START_HOUR + i).padStart(2, '0')}:00
          </span>
        ))}
      </div>
    </div>
  );
}

export default function TodayBakeSection() {
  const {
    data: branches = [],
    isLoading: branchesLoading,
    isError: branchesError,
    refetch: refetchBranches,
  } = useBranches();
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [sliderMins, setSliderMins] = useState(() => {
    const { hour, minute } = getLondonTimeParts(new Date());
    const mins = (hour - START_HOUR) * 60 + minute;
    return Math.max(0, Math.min(TOTAL_MINS, Math.round(mins / STEP) * STEP));
  });

  // Default to first branch once loaded
  useEffect(() => {
    if (branches.length > 0 && !selectedBranch) setSelectedBranch(branches[0]);
  }, [branches, selectedBranch]);

  const branchSlug = selectedBranch?.slug ?? '';
  const {
    data: inventory = [],
    isLoading: inventoryLoading,
    isError: inventoryError,
    refetch: refetchInventory,
  } = useBranchToday(branchSlug);
  const isLoading = branchesLoading || (!!branches.length && !selectedBranch) || inventoryLoading;
  const noBranches = !branchesLoading && !branchesError && branches.length === 0;
  const noInventory = !!selectedBranch && !inventoryLoading && !inventoryError && inventory.length === 0;
  const unavailableMessage = branchesError || inventoryError
    ? "We couldn't load today's bake. Please try again."
    : noBranches
      ? 'Bakery availability is not available yet.'
      : noInventory
        ? "Today's bake hasn't been published yet."
        : null;

  const selectedLabel = minsToLabel(sliderMins);
  const availableNow = inventory.filter(
    (i) => isAvailableAt(i, sliderMins) === 'available'
  );
  const bakedToday = inventory.reduce((total, item) => total + item.qty_baked, 0);
  const firstReady = inventory
    .map((item) => item.ready_at)
    .filter((time): time is string => !!time)
    .sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];

  function retryAvailability() {
    if (branchesError || noBranches) {
      void refetchBranches();
    } else {
      void refetchInventory();
    }
  }

  return (
    <section id="todays-bake" className="today-bake-section bg-cream-100 dark:bg-brown-800 px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="today-bake__intro">
          <div>
            <p className="section-eyebrow mb-3">05:40 — Today's bake</p>
            <h2 className="today-bake__title">
              {unavailableMessage ? (
                <>Today's<br /><em>availability.</em></>
              ) : (
                <>
                  Come at{' '}
                  <m.span
                    key={selectedLabel}
                    initial={{ opacity: 0.45, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="tabular-nums"
                  >
                    {selectedLabel}.
                  </m.span>
                  <br />
                  <m.span
                    key={availableNow.length}
                    initial={{ opacity: 0.45, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    {isLoading
                      ? '…'
                      : `${availableNow.length} ${availableNow.length === 1 ? 'is' : 'are'} left.`}
                  </m.span>
                </>
              )}
            </h2>
          </div>
          <div className="today-bake__aside">
            <p>
              {unavailableMessage
                ? 'See what is fresh at your nearest Golden Crust bakery.'
                : "One bake a day. Drag the line to your arrival time and see what's still on the counter."}
            </p>
            <Link to="/menu" className="today-bake__menu-link">
              See the full menu <span aria-hidden>→</span>
            </Link>
            {!unavailableMessage && !isLoading && (
              <p className="today-bake__meta">
                <span aria-hidden />
                {bakedToday} baked today
                {firstReady && ` · first out ${formatLondonTime(new Date(firstReady))}`}
              </p>
            )}
          </div>
        </div>

        {unavailableMessage ? (
          <HomeDataNotice message={unavailableMessage} onRetry={retryAvailability} />
        ) : (
          <>
            {branches.length > 1 && (
              <div className="today-bake__branches" role="group" aria-label="Select branch">
                {branches.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBranch(b)}
                    className={`today-bake__branch ${
                      selectedBranch?.id === b.id
                        ? 'today-bake__branch--active'
                        : ''
                    }`}
                    aria-pressed={selectedBranch?.id === b.id}
                  >
                    {b.name.replace('Golden Crust – ', '')}
                  </button>
                ))}
              </div>
            )}

            <div className="today-bake__track">
              <TimeSlider value={sliderMins} onChange={setSliderMins} />
            </div>

            <div className="today-bake__products" aria-live="polite">
              {isLoading
                ? Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="today-bake__product-skeleton">
                      <Skeleton className="h-24 w-full rounded-lg" />
                      <div className="flex flex-col gap-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))
                : inventory.map((item) => {
                    const status = isAvailableAt(item, sliderMins);
                    const soldOutTime = item.sold_out_at
                      ? formatLondonTime(new Date(item.sold_out_at))
                      : null;
                    const readyTime = item.ready_at
                      ? formatLondonTime(new Date(item.ready_at))
                      : null;

                    return (
                      <m.div
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.35 }}
                        className={`today-bake__product ${status === 'sold-out' ? 'today-bake__product--sold' : ''}`}
                      >
                        {item.products && (
                          <Link to={`/menu/${item.products.slug}`} className="today-bake__product-image">
                            {item.products.image_url ? (
                            <img
                              src={item.products.image_url}
                              alt={item.products.name}
                              width={220}
                              height={150}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover"
                              onError={(event) => {
                                event.currentTarget.style.display = 'none';
                              }}
                            />
                            ) : <span aria-hidden />}
                          </Link>
                        )}
                        <div className="today-bake__product-copy">
                          {item.products && (
                            <Link
                              to={`/menu/${item.products.slug}`}
                              className="today-bake__product-name"
                            >
                              {item.products.name}
                            </Link>
                          )}
                          <p className="today-bake__product-time">
                            {readyTime && `Out ${readyTime}`}
                            {status === 'sold-out' && soldOutTime && ` · gone ${soldOutTime}`}
                          </p>
                          <div className="today-bake__product-foot">
                            <span className="today-bake__product-price">
                              £{item.products?.price.toFixed(2)}
                            </span>
                            <span className={`today-bake__product-status today-bake__product-status--${status}`}>
                              {status === 'available'
                                ? `${item.qty_left} left`
                                : status === 'sold-out'
                                  ? 'Gone'
                                  : `Out ${readyTime ?? 'soon'}`}
                            </span>
                          </div>
                        </div>
                      </m.div>
                    );
                  })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
