import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCakes } from '@/hooks/useProducts';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { EditorialPageHero } from '@/components/layout/EditorialPageHero';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Chip } from '@/components/ui/Chip';
import { Button } from '@/components/ui/Button';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LazyImage } from '@/components/ui/LazyImage';
import { CakeMiniBuilder } from '@/components/features/CakeMiniBuilder';
import type { Product } from '@/types/api';

export default function CakesPage() {
  const { data: cakes = [], isLoading, isError, refetch } = useCakes();
  const [builderCake, setBuilderCake] = useState<Product | null>(null);

  return (
    <PageTransition>
      <SEO
        title="Celebration Cakes"
        description="Custom-made celebration cakes for every occasion. Order 48 hours ahead. Available from our Marylebone and Notting Hill branches."
      />

      <EditorialPageHero
        eyebrow="Made to order · 48h notice"
        title={<>A cake for<br /><em>your moment.</em></>}
        description="Choose a design, size and flavour. We will make it fresh for your celebration and box it for collection."
        image="https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1400&q=85"
        imageAlt="A strawberry celebration cake"
        stamp="Made to order"
        stampDetail="Prepared fresh for your celebration"
        primaryAction={{ label: 'Order a cake', to: '/order?cake=custom' }}
        secondaryAction={{ label: 'See the menu', to: '/menu' }}
      />

      {/* Lead time notice */}
      <div className="bg-gold-300/20 border-y border-gold-300/40 py-4 px-4 sm:px-6 text-center">
        <p className="text-sm font-sans text-brown-700 dark:text-gold-300">
          ⏱  All celebration cakes require at least <strong>48 hours' notice</strong>.
          Some designs need 72 hours. Contact us to discuss.
        </p>
      </div>

      {/* Cake gallery */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <SectionHeader eyebrow="The collection" title="Choose your cake" className="mb-10" />

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        ) : isError ? (
          <ErrorState onRetry={refetch} />
        ) : cakes.length === 0 ? (
          <EmptyState title="No cakes right now" description="Check back soon." icon="🎂" />
        ) : (
          <div>
            {cakes[0] && (
              <article className="mb-10 grid overflow-hidden rounded-[2rem] border border-border bg-surface shadow-card lg:grid-cols-[1.15fr_0.85fr]">
                <Link to={`/cakes/${cakes[0].slug}`} aria-label={cakes[0].name} className="block">
                  <LazyImage
                    src={cakes[0].image_url ?? 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1200&q=85'}
                    alt={cakes[0].name}
                    width={1200}
                    height={900}
                    className="h-full min-h-72 w-full aspect-[4/3] lg:aspect-auto"
                  />
                </Link>
                <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">The celebration collection</p>
                  <div className="mb-3 flex flex-wrap gap-1">
                    {cakes[0].is_vegan && <Chip label="Vegan" variant="green" />}
                    {cakes[0].cake_options && (
                      <Chip label={`${cakes[0].cake_options.lead_time_hours}h notice`} variant="gold" />
                    )}
                  </div>
                  <Link to={`/cakes/${cakes[0].slug}`}>
                    <h3 className="font-display text-3xl leading-tight text-text-primary transition-colors hover:text-accent sm:text-4xl">
                      {cakes[0].name}
                    </h3>
                  </Link>
                  {cakes[0].description && (
                    <p className="mt-4 max-w-lg text-sm leading-relaxed text-text-secondary sm:text-base">
                      {cakes[0].description}
                    </p>
                  )}
                  {cakes[0].cake_options?.sizes && (
                    <p className="mt-4 text-xs text-text-muted">
                      Sizes: {cakes[0].cake_options.sizes.map((size) => size.label).join(' · ')}
                    </p>
                  )}
                  <div className="mt-7 flex flex-wrap items-center gap-5 border-t border-border pt-5">
                    <span className="font-display text-3xl text-text-primary">From £{cakes[0].price.toFixed(2)}</span>
                    <Button size="md" onClick={() => setBuilderCake(cakes[0])}>Build your cake</Button>
                  </div>
                </div>
              </article>
            )}

            {cakes.length > 1 && (
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                {cakes.slice(1).map((cake: Product) => (
                  <article key={cake.id} className="overflow-hidden rounded-3xl border border-border bg-surface shadow-card transition-shadow duration-300 hover:shadow-card-hover">
                    <Link to={`/cakes/${cake.slug}`} aria-label={cake.name}>
                      <LazyImage
                        src={cake.image_url ?? 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=800&q=80'}
                        alt={cake.name}
                        width={800}
                        height={600}
                        className="aspect-[4/3] w-full"
                      />
                    </Link>
                    <div className="p-6">
                      <div className="mb-3 flex flex-wrap gap-1">
                        {cake.is_vegan && <Chip label="Vegan" variant="green" />}
                        {cake.cake_options && (
                          <Chip label={`${cake.cake_options.lead_time_hours}h notice`} variant="gold" />
                        )}
                      </div>
                      <Link to={`/cakes/${cake.slug}`}>
                        <h3 className="mb-2 font-display text-2xl text-text-primary transition-colors hover:text-accent">
                          {cake.name}
                        </h3>
                      </Link>
                      {cake.description && (
                        <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-text-secondary">
                          {cake.description}
                        </p>
                      )}
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-display text-2xl text-text-primary">From £{cake.price.toFixed(2)}</span>
                        <Button size="sm" onClick={() => setBuilderCake(cake)}>Customise →</Button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Mini builder sheet */}
        {builderCake && (
          <CakeMiniBuilder cake={builderCake} onClose={() => setBuilderCake(null)} />
        )}
      </div>

      {/* Process section */}
      <div className="bg-cream-100 dark:bg-brown-800 py-16 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <SectionHeader eyebrow="How it works" title="From brief to box" align="center" className="mb-12" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: '01', title: 'Tell us about it', body: 'Share the occasion, who it\'s for, and any design ideas via our order form or in person.' },
              { step: '02', title: 'We plan the bake', body: 'Our baker confirms the design, timeline, and final price. You pay a 50% deposit.' },
              { step: '03', title: 'Collect and celebrate', body: 'Pick up your cake from your chosen branch on the agreed day, beautifully boxed.' },
            ].map((s) => (
              <div key={s.step} className="text-center">
                <span className="font-display text-5xl text-gold-400 dark:text-gold-300">{s.step}</span>
                <h3 className="font-display text-xl text-text-primary mt-2 mb-2">{s.title}</h3>
                <p className="text-sm text-text-secondary">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
