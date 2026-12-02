import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useBranches } from '@/hooks/useBranches';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { EditorialPageHero } from '@/components/layout/EditorialPageHero';
import { Chip } from '@/components/ui/Chip';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { LazyImage } from '@/components/ui/LazyImage';
import { staggerContainer, staggerItem } from '@/lib/animations';
import type { Branch } from '@/types/api';

function isOpenNow(opensAt: string, closesAt: string): boolean {
  const now = new Date();
  const [oh, om] = opensAt.split(':').map(Number);
  const [ch, cm] = closesAt.split(':').map(Number);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  return nowMins >= oh * 60 + om && nowMins < ch * 60 + cm;
}

export default function LocationsPage() {
  const { data: branches = [], isLoading, isError, refetch } = useBranches();

  return (
    <PageTransition>
      <SEO title="Locations" description="Find Golden Crust Bakery in Marylebone, Shoreditch, and Notting Hill. Open from 07:00 daily." />

      <EditorialPageHero
        eyebrow="Three London neighbourhoods"
        title={<>One bakery.<br /><em>Three corners.</em></>}
        description="Find your nearest Golden Crust. Each shop has its own neighbourhood feel, with the same fresh bake every morning."
        image="https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=1400&q=85"
        imageAlt="Warm neighborhood cafe interior"
        stamp="Come on in"
        stampDetail="Open from 07:00 every day"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-3xl overflow-hidden border border-border">
                <Skeleton className="w-full aspect-[4/3]" rounded="sm" />
                <div className="p-6 flex flex-col gap-3">
                  <Skeleton className="h-6 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <ErrorState onRetry={refetch} />
        ) : (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {branches.map((branch: Branch) => {
              const open = isOpenNow(branch.opens_at, branch.closes_at);
              return (
                <motion.article
                  key={branch.id}
                  variants={staggerItem}
                  className="bg-surface rounded-3xl border border-border overflow-hidden shadow-card hover:shadow-card-hover transition-shadow duration-300 flex flex-col"
                >
                  <Link to={`/locations/${branch.slug}`} aria-label={branch.name}>
                    <LazyImage
                      src={branch.image_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=800&q=80'}
                      alt={branch.name}
                      width={800}
                      height={600}
                      className="w-full aspect-[4/3]"
                    />
                  </Link>
                  <div className="p-6 flex flex-col gap-4 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/locations/${branch.slug}`}>
                        <h3 className="font-display text-xl text-text-primary hover:text-accent transition-colors">
                          {branch.name.replace('Golden Crust – ', '')}
                        </h3>
                      </Link>
                      <span className={`shrink-0 px-2 py-0.5 rounded-full text-2xs font-sans font-semibold ${
                        open ? 'bg-emerald-100 text-emerald-800' : 'bg-cream-200 text-text-muted'
                      }`}>
                        {open ? 'Open now' : 'Closed'}
                      </span>
                    </div>

                    <p className="text-sm text-text-secondary">{branch.address}</p>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-text-muted">
                        {branch.opens_at} – {branch.closes_at}
                      </span>
                    </div>

                    {/* Features */}
                    <div className="flex flex-wrap gap-1.5">
                      {branch.features.map((f) => (
                        <Chip key={f} label={f} variant="muted" size="sm" />
                      ))}
                    </div>

                    <div className="flex gap-3 mt-auto pt-2">
                      {branch.phone && (
                        <a
                          href={`tel:${branch.phone}`}
                          className="text-sm font-medium text-accent hover:underline"
                        >
                          {branch.phone}
                        </a>
                      )}
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.address)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium text-text-secondary hover:text-accent transition-colors ml-auto"
                        aria-label={`Directions to ${branch.name}`}
                      >
                        Directions →
                      </a>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        )}
      </div>
    </PageTransition>
  );
}
