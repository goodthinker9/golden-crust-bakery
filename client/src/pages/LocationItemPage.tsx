import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useBranch, useBranchToday } from '@/hooks/useBranches';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { Chip } from '@/components/ui/Chip';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { LazyImage } from '@/components/ui/LazyImage';
import type { InventoryItem } from '@/types/api';

function isOpenNow(opensAt: string, closesAt: string) {
  const now = new Date();
  const [oh, om] = opensAt.split(':').map(Number);
  const [ch, cm] = closesAt.split(':').map(Number);
  const nowMins = now.getHours() * 60 + now.getMinutes();
  return nowMins >= oh * 60 + om && nowMins < ch * 60 + cm;
}

export default function LocationItemPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: branch, isLoading, isError } = useBranch(slug ?? '');
  const { data: todayBake = [] } = useBranchToday(slug ?? '');

  if (isLoading) {
    return (
      <PageTransition>
        <div className="max-w-5xl mx-auto px-4 py-16">
          <Skeleton className="w-full aspect-video rounded-3xl mb-8" />
          <Skeleton className="h-12 w-1/2 mb-4" />
          <Skeleton className="h-5 w-full" />
        </div>
      </PageTransition>
    );
  }
  if (isError || !branch) return <PageTransition><ErrorState /></PageTransition>;

  const open = isOpenNow(branch.opens_at, branch.closes_at);
  const available = todayBake.filter((i: InventoryItem) => !i.sold_out_at);
  const soldOut = todayBake.filter((i: InventoryItem) => i.sold_out_at);

  return (
    <PageTransition>
      <SEO
        title={branch.name}
        description={`${branch.name} — ${branch.address}. Opens ${branch.opens_at}, closes ${branch.closes_at}.`}
        image={branch.image_url ?? undefined}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        <nav className="text-xs text-text-muted mb-8 flex gap-2" aria-label="Breadcrumb">
          <Link to="/locations" className="hover:text-accent">Locations</Link>
          <span>/</span>
          <span className="text-text-secondary">{branch.name.replace('Golden Crust – ', '')}</span>
        </nav>

        {/* Hero image */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65 }}
          className="relative mb-12 aspect-[1.65] overflow-hidden rounded-[2rem] bg-cream-100 shadow-card-hover"
        >
          <LazyImage
            src={branch.image_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1200&q=80'}
            alt={branch.name}
            width={1400}
            height={850}
            className="h-full w-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-brown-900/80 via-brown-900/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-6 text-cream-50 sm:p-10">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold-300">A Golden Crust bakery</p>
              <h1 className="font-display text-4xl leading-none sm:text-6xl">{branch.name.replace('Golden Crust – ', '')}</h1>
              <p className="mt-3 text-sm text-cream-100/85">{branch.address}</p>
            </div>
            <span className={`rounded-full px-4 py-2 text-xs font-semibold ${
              open ? 'bg-emerald-100 text-emerald-800' : 'bg-cream-100 text-text-muted'
            }`}>
              {open ? 'Open now' : 'Closed'}
            </span>
          </div>
        </motion.div>

        <div className="grid gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-14">
          {/* Info column */}
          <div className="flex flex-col gap-5">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">Plan your visit</p>
              <h2 className="font-display text-3xl text-text-primary">A neighbourhood favourite.</h2>
            </div>

            <div className="rounded-2xl border border-border bg-cream-100 p-5 dark:bg-brown-800">
              <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-2">Hours</p>
              <p className="font-display text-lg text-text-primary">{branch.opens_at} – {branch.closes_at}</p>
              <p className="text-xs text-text-muted">Monday – Sunday</p>
            </div>

            {branch.phone && (
              <a href={`tel:${branch.phone}`} className="text-sm font-medium text-accent hover:underline">
                📞 {branch.phone}
              </a>
            )}

            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-text-secondary hover:text-accent transition-colors"
            >
              Get directions →
            </a>

            {/* Features */}
            <div>
              <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-2">Features</p>
              <div className="flex flex-wrap gap-1.5">
                {branch.features.map((f) => (
                  <Chip key={f} label={f} variant="default" />
                ))}
              </div>
            </div>
          </div>

          {/* Today's bake column */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">Fresh from this kitchen</p>
            <h2 className="mb-6 font-display text-3xl text-text-primary">Today's bake.</h2>

            {todayBake.length === 0 ? (
              <p className="text-text-muted text-sm">No inventory data for today yet.</p>
            ) : (
              <>
                {available.length > 0 && (
                  <div className="mb-8">
                    <p className="text-xs font-sans font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-3">
                      Still available
                    </p>
                    <div className="flex flex-col gap-3">
                      {available.map((item: InventoryItem) => (
                        <div key={item.id} className="flex items-center gap-4 py-3 border-b border-border">
                          {item.products && (
                            <Link to={`/menu/${item.products.slug}`} className="shrink-0">
                              <img
                                src={item.products.image_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=120&q=60'}
                                alt={item.products.name}
                                width={48}
                                height={48}
                                loading="lazy"
                                className="w-12 h-12 rounded-xl object-cover"
                              />
                            </Link>
                          )}
                          <div className="flex-1">
                            {item.products && (
                              <Link to={`/menu/${item.products.slug}`} className="font-sans font-medium text-text-primary hover:text-accent transition-colors">
                                {item.products.name}
                              </Link>
                            )}
                            {item.ready_at && (
                              <p className="text-xs text-text-muted">
                                Ready since {new Date(item.ready_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                              </p>
                            )}
                          </div>
                          <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {item.qty_left} left
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {soldOut.length > 0 && (
                  <div>
                    <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-3">
                      Sold out today
                    </p>
                    <div className="flex flex-col gap-2">
                      {soldOut.map((item: InventoryItem) => (
                        <div key={item.id} className="flex items-center gap-3 py-2 opacity-50">
                          <span className="text-sm text-text-muted line-through">
                            {item.products?.name ?? 'Unknown'}
                          </span>
                          {item.sold_out_at && (
                            <span className="text-xs text-text-muted">
                              Gone {new Date(item.sold_out_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
