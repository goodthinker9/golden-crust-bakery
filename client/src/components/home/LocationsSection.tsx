import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useBranches } from '@/hooks/useBranches';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Chip } from '@/components/ui/Chip';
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
  const {
    data: branches = [],
    isLoading,
    isError,
    refetch,
  } = useBranches();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (branches.length > 0) setActive(0);
  }, [branches.length]);

  const branch: Branch | undefined = (branches as Branch[])[active];

  return (
    <section className="bg-cream-100 dark:bg-brown-800 py-20 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          eyebrow="Come by"
          title={<>Three shops.<br /><em>One oven.</em></>}
          className="mb-10"
        />

        {isLoading ? (
          <div className="grid md:grid-cols-2 gap-10">
            <Skeleton className="w-full aspect-video rounded-3xl" />
            <div className="flex flex-col gap-4">
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-3/4" />
            </div>
          </div>
        ) : isError && branches.length === 0 ? (
          <HomeDataNotice message="Bakery locations couldn't be loaded." onRetry={() => { void refetch(); }} />
        ) : branches.length === 0 ? (
          <HomeDataNotice message="There are no bakery locations to show right now." />
        ) : (
          <>
            {/* Tab buttons */}
            <div className="flex gap-2 flex-wrap mb-8">
              {branches.map((b, i) => (
                <button
                  key={b.id}
                  onClick={() => setActive(i)}
                  className={`px-5 py-2 rounded-full font-sans font-medium text-sm border transition-colors ${
                    active === i
                      ? 'bg-brown-900 text-cream-50 border-brown-900 dark:bg-cream-50 dark:text-brown-900 dark:border-cream-50'
                      : 'border-border text-text-secondary hover:border-accent hover:text-accent'
                  }`}
                  aria-pressed={active === i}
                >
                  {b.name.replace('Golden Crust – ', '')}
                </button>
              ))}
            </div>

            {branch && (
              <div className="grid md:grid-cols-2 gap-10 items-center">
                {/* Image */}
                <LazyImage
                  src={branch.image_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1200&q=80'}
                  alt={branch.name}
                  width={1200}
                  height={700}
                  className="w-full aspect-video rounded-3xl"
                />

                {/* Info */}
                <div className="flex flex-col gap-5">
                  <div className="flex items-center gap-3">
                    <h3 className="font-display text-3xl text-text-primary">
                      {branch.name.replace('Golden Crust – ', '')}
                    </h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-sans font-semibold ${
                      isOpen(branch.opens_at, branch.closes_at)
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-cream-200 dark:bg-brown-700 text-text-muted'
                    }`}>
                      {isOpen(branch.opens_at, branch.closes_at) ? 'Open now' : 'Closed'}
                    </span>
                  </div>

                  <p className="text-text-secondary">{branch.address}</p>

                  <div className="bg-surface rounded-2xl p-4 flex flex-col gap-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-text-muted">Hours</span>
                      <span className="font-medium text-text-primary tabular-nums">
                        {branch.opens_at} – {branch.closes_at}
                      </span>
                    </div>
                    {branch.phone && (
                      <div className="flex justify-between text-sm">
                        <span className="text-text-muted">Phone</span>
                        <a href={`tel:${branch.phone}`} className="font-medium text-accent hover:underline">
                          {branch.phone}
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {branch.features.map((f) => <Chip key={f} label={f} variant="default" />)}
                  </div>

                  <div className="flex gap-4">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.address)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-accent hover:underline"
                    >
                      Directions →
                    </a>
                    <Link
                      to={`/locations/${branch.slug}`}
                      className="text-sm font-medium text-text-secondary hover:text-accent transition-colors"
                    >
                      Today's bake →
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
