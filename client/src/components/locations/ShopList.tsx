import { Link } from 'react-router-dom';
import { m, useReducedMotion } from 'framer-motion';
import { isLondonTimeOpen } from '@/lib/londonTime';
import type { Branch } from '@/types/api';
import { shopDetail, shopName } from './locationsData';

interface ShopListProps {
  branches: Branch[];
  active: number;
  onSelect: (index: number) => void;
}

export function ShopList({ branches, active, onSelect }: ShopListProps) {
  const reduce = useReducedMotion();

  return (
    <div className="loc-list">
      {branches.map((branch, index) => {
        const open = isLondonTimeOpen(branch.opens_at, branch.closes_at);
        const detail = shopDetail(branch);
        const [street, ...area] = branch.address.split(',');
        return (
          <m.article
            key={branch.id}
            className={`loc-card ${active === index ? 'loc-card--active' : ''}`}
            initial={reduce ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: index * 0.07, ease: [0.19, 1, 0.22, 1] }}
            onMouseEnter={() => onSelect(index)}
          >
            <div className="loc-card__head">
              <span className="loc-card__num" aria-hidden>
                {index + 1}
              </span>

              <div className="loc-card__titles">
                <button
                  type="button"
                  className="loc-card__name"
                  onClick={() => onSelect(index)}
                  aria-pressed={active === index}
                >
                  {shopName(branch)}
                </button>
                <p className="loc-card__note">{detail.note}</p>
              </div>

              <span className={`loc-card__state ${open ? 'is-open' : ''}`}>
                {open ? `Open now · until ${branch.closes_at}` : `Opens ${branch.opens_at}`}
              </span>
            </div>

            <p className="loc-card__blurb">{detail.blurb}</p>
            <p className="loc-card__address">
              {street}
              {area.length > 0 && (
                <>
                  <br />
                  {area.join(',').trim()}
                </>
              )}
            </p>

            <div className="loc-card__links">
              {branch.phone && <a href={`tel:${branch.phone}`}>{branch.phone}</a>}
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.address)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Directions <span aria-hidden>→</span>
              </a>
              <Link to={`/locations/${branch.slug}`}>
                Shop page <span aria-hidden>→</span>
              </Link>
            </div>
          </m.article>
        );
      })}
    </div>
  );
}
