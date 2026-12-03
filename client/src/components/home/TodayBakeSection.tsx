import { useState, useEffect } from 'react';
import type { PointerEvent as ReactPointerEvent, KeyboardEvent as ReactKeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useBranches, useBranchToday } from '@/hooks/useBranches';
import { SectionHeader } from '@/components/ui/SectionHeader';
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
        role="slider"
        aria-label="Time slider"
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
        <motion.div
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

  function retryAvailability() {
    if (branchesError || noBranches) {
      void refetchBranches();
    } else {
      void refetchInventory();
    }
  }

  return (
    <section id="todays-bake" className="bg-cream-100 dark:bg-brown-800 py-20 px-4 sm:px-6 overflow-hidden">
      <div className="max-w-5xl mx-auto">
        <SectionHeader
          eyebrow="05:40 — Today's bake"
          title={unavailableMessage ? "Today's availability" : (
            <>
              Come at{' '}
              <motion.span
                key={selectedLabel}
                initial={{ opacity: 0.4, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-accent tabular-nums"
              >
                {selectedLabel}
              </motion.span>
              .{' '}
              <motion.span key={availableNow.length} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }}>
                {isLoading ? '…' : `${availableNow.length} left`}
              </motion.span>
            </>
          )}
          subtitle={unavailableMessage
            ? 'See what is fresh at your nearest Golden Crust bakery.'
            : "Drag the slider to see what's on the counter at any point in the morning."}
          className="mb-10"
        />

        {unavailableMessage ? (
          <HomeDataNotice message={unavailableMessage} onRetry={retryAvailability} />
        ) : (
          <>
            {branches.length > 1 && (
              <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Select branch">
                {branches.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => setSelectedBranch(b)}
                    className={`rounded-full border px-4 py-1.5 font-sans text-sm font-medium transition-colors ${
                      selectedBranch?.id === b.id
                        ? 'border-brown-900 bg-brown-900 text-cream-50 dark:border-cream-50 dark:bg-cream-50 dark:text-brown-900'
                        : 'border-border text-text-secondary hover:border-accent hover:text-accent'
                    }`}
                  >
                    {b.name.replace('Golden Crust – ', '')}
                  </button>
                ))}
              </div>
            )}

            <TimeSlider value={sliderMins} onChange={setSliderMins} />

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {isLoading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex gap-3 rounded-2xl border border-border bg-surface p-4">
                      <Skeleton className="h-16 w-16 rounded-xl" />
                      <div className="flex flex-1 flex-col gap-2">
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
                      <motion.div
                        key={item.id}
                        layout
                        animate={{ opacity: status === 'sold-out' ? 0.45 : 1 }}
                        className="flex gap-3 rounded-2xl border border-border bg-surface p-4"
                      >
                        {item.products?.image_url && (
                          <Link to={`/menu/${item.products.slug}`} className="shrink-0">
                            <img
                              src={item.products.image_url}
                              alt={item.products.name}
                              width={64}
                              height={64}
                              loading="lazy"
                              className="h-16 w-16 rounded-xl object-cover"
                            />
                          </Link>
                        )}
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          {item.products && (
                            <Link
                              to={`/menu/${item.products.slug}`}
                              className="truncate font-sans text-sm font-medium text-text-primary transition-colors hover:text-accent"
                            >
                              {item.products.name}
                            </Link>
                          )}
                          <p className="text-xs text-text-muted">
                            {status === 'available' && `${item.qty_left} on the counter`}
                            {status === 'sold-out' && soldOutTime && `Gone ${soldOutTime}`}
                            {status === 'not-ready' && readyTime && `Ready at ${readyTime}`}
                          </p>
                          <span
                            className={`text-2xs font-semibold uppercase tracking-wide ${
                              status === 'available'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : status === 'sold-out'
                                  ? 'text-red-500'
                                  : 'text-amber-500'
                            }`}
                          >
                            {status === 'available' ? 'On the counter' : status === 'sold-out' ? 'Sold out' : 'Not yet ready'}
                          </span>
                        </div>
                      </motion.div>
                    );
                  })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
