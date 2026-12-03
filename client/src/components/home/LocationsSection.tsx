import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useBranches } from '@/hooks/useBranches';
import { Skeleton } from '@/components/ui/Skeleton';
import { LazyImage } from '@/components/ui/LazyImage';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import { getLondonTimeParts } from '@/lib/londonTime';
import type { Branch } from '@/types/api';

function isOpen(opensAt: string, closesAt: string) {
  const { hour, minute } = getLondonTimeParts(new Date());
  const [oh, om] = opensAt.split(':').map(Number);
  const [ch, cm] = closesAt.split(':').map(Number);
  const mins = hour * 60 + minute;
  return mins >= oh * 60 + om && mins < ch * 60 + cm;
}

export default function LocationsSection() {
  const { data: branches = [], isLoading, isError, refetch } = useBranches();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (branches.length > 0) setActive(0);
  }, [branches.length]);

  const branch = (branches as Branch[])[active];

  return (
    <section className="section-alt py-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">

        <p className="section-eyebrow mb-2">Come by</p>

        <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-4 mb-12">
          <h2 className="section-title">
            Three shops.<br /><em>One oven.</em>
          </h2>
          <Link to="/locations" className="text-sm font-medium text-accent hover:underline shrink-0 self-end">
            All locations →
          </Link>
        </div>

        {isLoading ? (
          <div className="grid md:grid-cols-[auto_1fr] gap-10">
            <div className="flex md:flex-col gap-2">
              {[1,2,3].map(i => <Skeleton key={i} className="h-10 w-28" />)}
            </div>
            <Skeleton className="w-full aspect-video rounded-2xl" />
          </div>
        ) : isError && branches.length === 0 ? (
          <HomeDataNotice message="Locations couldn't be loaded." onRetry={() => { void refetch(); }} />
        ) : branches.length === 0 ? (
          <HomeDataNotice message="No locations available right now." />
        ) : (
          <div className="grid md:grid-cols-[200px_1fr] gap-10 items-start">
            {/* Tab list — numbered like Fika */}
            <div className="flex md:flex-col gap-1">
              {(branches as Branch[]).map((b, i) => {
                const open = isOpen(b.opens_at, b.closes_at);
                return (
                  <button
                    key={b.id}
                    onClick={() => setActive(i)}
                    className={`location-tab ${active === i ? 'location-tab--active' : ''}`}
                    aria-pressed={active === i}
                  >
                    <span className="location-tab__num">{i + 1}</span>
                    <span className="location-tab__name">{b.name.replace('Golden Crust – ', '')}</span>
                    <span className={`location-tab__status ${open ? 'location-tab__status--open' : ''}`}>
                      {open ? 'Open' : 'Closed'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Detail panel */}
            {branch && (
              <div className="flex flex-col gap-6">
                <LazyImage
                  src={branch.image_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1200&q=80'}
                  alt={branch.name}
                  width={1200}
                  height={500}
                  className="w-full aspect-[21/9] rounded-2xl"
                />

                <div className="grid sm:grid-cols-2 gap-6">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-display text-2xl text-text-primary">
                        {branch.name.replace('Golden Crust – ', '')}
                      </h3>
                      <span className={`text-xs font-sans font-semibold ${
                        isOpen(branch.opens_at, branch.closes_at)
                          ? 'text-emerald-600'
                          : 'text-text-muted'
                      }`}>
                        {isOpen(branch.opens_at, branch.closes_at) ? 'Open now' : 'Closed'}
                      </span>
                    </div>
                    <p className="text-sm text-text-secondary mb-1">{branch.address}</p>
                    <p className="text-sm text-text-muted">{branch.opens_at} – {branch.closes_at}</p>

                    {branch.features.length > 0 && (
                      <ul className="mt-3 flex flex-col gap-0.5">
                        {branch.features.map((f) => (
                          <li key={f} className="text-xs text-text-muted before:content-['·'] before:mr-1.5">
                            {f.replace('-', ' ')}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 justify-end">
                    {branch.phone && (
                      <a href={`tel:${branch.phone}`} className="text-sm font-medium text-text-primary hover:text-accent transition-colors">
                        {branch.phone}
                      </a>
                    )}
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.address)}`}
                      target="_blank" rel="noopener noreferrer"
                      className="text-sm font-medium text-accent hover:underline"
                    >
                      Directions →
                    </a>
                    <Link to={`/locations/${branch.slug}`} className="text-sm font-medium text-text-secondary hover:text-accent transition-colors">
                      Shop page →
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
