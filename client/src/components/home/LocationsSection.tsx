import { useState } from 'react';
import { Link } from 'react-router-dom';
import { m } from 'framer-motion';
import { useBranches } from '@/hooks/useBranches';
import { Skeleton } from '@/components/ui/Skeleton';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import { getLondonTimeParts } from '@/lib/londonTime';
import type { Branch } from '@/types/api';

function isOpen(opensAt: string, closesAt: string) {
  const { hour, minute } = getLondonTimeParts(new Date());
  const [openHour, openMinute] = opensAt.split(':').map(Number);
  const [closeHour, closeMinute] = closesAt.split(':').map(Number);
  const now = hour * 60 + minute;
  return now >= openHour * 60 + openMinute && now < closeHour * 60 + closeMinute;
}

function branchName(branch: Branch) {
  return branch.name.replace('Golden Crust – ', '');
}

export default function LocationsSection() {
  const { data: branches = [], isLoading, isError, refetch } = useBranches();
  const [active, setActive] = useState(0);

  return (
    <section className="locations-section">
      <div className="locations-section__inner">
        <div className="locations-section__heading">
          <div>
            <p className="section-eyebrow mb-3">Come by</p>
            <h2 className="section-title">
              Three shops.<br /><em>Find your bakery.</em>
            </h2>
          </div>
          <div className="locations-section__intro">
            <p>Find each bakery’s address, opening hours and directions.</p>
            <Link to="/locations" className="locations-section__all">
              All locations <span aria-hidden>→</span>
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div className="locations-section__loading">
            <Skeleton className="h-48 w-full rounded-2xl" />
            <div className="locations-section__cards">
              {[1, 2, 3].map((index) => <Skeleton key={index} className="h-80 rounded-2xl" />)}
            </div>
          </div>
        ) : isError && branches.length === 0 ? (
          <HomeDataNotice message="Locations couldn't be loaded." onRetry={() => { void refetch(); }} />
        ) : branches.length === 0 ? (
          <HomeDataNotice message="No locations available right now." />
        ) : (
          <>
            <div className="locations-map" role="group" aria-label="Schematic map of Golden Crust locations">
              <svg className="locations-map__roads" viewBox="0 0 1200 240" preserveAspectRatio="none" aria-hidden="true">
                <path d="M20 42 C190 75 250 10 410 42 S650 96 800 45 1020 15 1180 52" />
                <path d="M12 186 C190 135 285 220 450 175 S720 130 890 183 1070 205 1190 158" />
                <path d="M180 0 L240 240 M390 0 L350 240 M600 0 L650 240 M820 0 L770 240 M1030 0 L1080 240" />
                <path className="locations-map__main-road" d="M0 130 C230 170 350 70 550 112 S860 187 1200 95" />
                <path className="locations-map__route" d="M150 154 C395 63 735 70 1055 148" />
              </svg>
              {branches.map((branch, index) => {
                const left = branches.length === 1 ? 50 : 14 + (72 * index) / (branches.length - 1);
                const top = index % 2 === 0 ? 59 : 28;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    className={`locations-map__pin ${active === index ? 'locations-map__pin--active' : ''}`}
                    style={{ left: `${left}%`, top: `${top}%` }}
                    onClick={() => setActive(index)}
                    aria-label={`Select ${branchName(branch)}`}
                    aria-pressed={active === index}
                  >
                    <span>{index + 1}</span>
                    <small>{branchName(branch)}</small>
                  </button>
                );
              })}
              <span className="locations-map__caption">Schematic map · London</span>
            </div>

            <div className="locations-section__cards">
              {(branches as Branch[]).map((branch, index) => {
                const open = isOpen(branch.opens_at, branch.closes_at);
                return (
                  <m.article
                    key={branch.id}
                    className={`location-card ${active === index ? 'location-card--active' : ''}`}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.4, delay: index * 0.06 }}
                  >
                    <div className="location-card__photo">
                      <img
                        src={branch.image_url ?? 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=900&q=80'}
                        alt={`${branchName(branch)} bakery`}
                        width={900}
                        height={600}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="location-card__number">{index + 1}</span>
                    </div>
                    <div className="location-card__body">
                      <div className="location-card__heading">
                        <button
                          type="button"
                          className="location-card__select"
                          onClick={() => setActive(index)}
                          aria-pressed={active === index}
                        >
                          {branchName(branch)}
                        </button>
                        <span className={`location-card__status ${open ? 'location-card__status--open' : ''}`}>
                          {open ? 'Open' : 'Closed'}
                        </span>
                      </div>
                      <p className="location-card__address">{branch.address}</p>
                      <p className="location-card__hours">{branch.opens_at} – {branch.closes_at}</p>
                      <div className="location-card__links">
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.address)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Directions <span aria-hidden>→</span>
                        </a>
                        <Link to={`/locations/${branch.slug}`}>Shop page</Link>
                      </div>
                    </div>
                  </m.article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
