import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import type { Branch } from '@/types/api';
import { PIN_POSITIONS, shopName, shopPhoto } from './locationsData';

interface ShopMapProps {
  branches: Branch[];
  active: number;
  onSelect: (index: number) => void;
}

export function ShopMap({ branches, active, onSelect }: ShopMapProps) {
  const reduce = useReducedMotion();
  const current = branches[Math.min(active, branches.length - 1)];

  return (
    <div className="loc-map" role="group" aria-label="Schematic map of our London shops">
      <svg
        className="loc-map__roads"
        viewBox="0 0 800 520"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect className="loc-map__block" x="30" y="120" width="180" height="140" rx="18" />
        <rect className="loc-map__block" x="250" y="40" width="150" height="120" rx="16" />
        <rect className="loc-map__block" x="430" y="140" width="200" height="130" rx="18" />
        <rect className="loc-map__block" x="60" y="330" width="210" height="150" rx="20" />
        <rect className="loc-map__block" x="470" y="330" width="240" height="140" rx="20" />
        <path className="loc-map__avenue" d="M-20 316 C150 262 300 372 460 312 S680 190 830 246" />
        <path d="M-10 92 C170 130 250 54 420 96 S680 140 820 84" />
        <path d="M-10 452 C180 400 300 486 470 436 S700 372 830 424" />
        <path d="M-10 196 C160 150 280 226 430 190 S680 128 830 168" />
        <path d="M150 -10 L196 530" />
        <path d="M370 -10 L320 530" />
        <path d="M560 -10 L620 530" />
        <path d="M700 -10 L740 530" />
        <path d="M40 -10 L80 530" />
        <path className="loc-map__route" d="M160 270 C290 130 500 118 632 291" />
      </svg>

      {branches.map((branch, index) => {
        const spot = PIN_POSITIONS[index % PIN_POSITIONS.length];
        const isActive = current?.id === branch.id;
        return (
          <button
            key={branch.id}
            type="button"
            className="loc-pin"
            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
            onClick={() => onSelect(index)}
            aria-pressed={isActive}
            aria-label={`Show ${shopName(branch)}`}
          >
            <span className="loc-pin__num">{index + 1}</span>
            <span className="loc-pin__label">{shopName(branch)}</span>
          </button>
        );
      })}

      {current && (
        <AnimatePresence mode="wait" initial={false}>
          <m.figure
            key={current.id}
            className="loc-map__photo"
            initial={reduce ? false : { opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.19, 1, 0.22, 1] }}
          >
            <img
              src={shopPhoto(current)}
              alt={`Inside ${shopName(current)}`}
              width={960}
              height={720}
              loading="lazy"
              decoding="async"
            />
            <figcaption>
              <span className="loc-dot" aria-hidden />
              {shopName(current)}
            </figcaption>
          </m.figure>
        </AnimatePresence>
      )}

      <span className="loc-map__caption">Schematic map · London</span>
    </div>
  );
}
