import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCakes } from '@/hooks/useProducts';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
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
  const navigate = useNavigate();

  return (
    <PageTransition>
      <SEO
        title="Celebration Cakes"
        description="Custom-made celebration cakes for every occasion. Order 48 hours ahead. Available from our Marylebone and Notting Hill branches."
      />

      {/* Hero */}
      <section className="bg-brown-900 text-cream-50 py-20 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto text-center">
          <p className="font-sans text-xs tracking-widest uppercase text-brown-400 mb-4">Made to order</p>
          <h1 className="font-display text-5xl md:text-7xl text-cream-50 mb-6 leading-tight">
            Cakes built<br /><em className="text-gold-400">for the moment.</em>
          </h1>
          <p className="text-brown-400 text-lg max-w-xl mx-auto mb-8">
            Every celebration cake is designed and made to order at our Marylebone studio.
            Minimum 48 hours' notice — the results are worth the wait.
          </p>
          <Button size="lg" onClick={() => navigate('/order')} magnetic>Book a cake</Button>
        </div>
      </section>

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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {cakes.map((cake: Product) => (
              <article key={cake.id} className="bg-surface rounded-3xl border border-border overflow-hidden shadow-card hover:shadow-card-hover transition-shadow duration-300">
                <Link to={`/cakes/${cake.slug}`} aria-label={cake.name}>
                  <LazyImage
                    src={cake.image_url ?? 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=800&q=80'}
                    alt={cake.name}
                    width={800}
                    height={600}
                    className="w-full aspect-[4/3]"
                  />
                </Link>
                <div className="p-6">
                  <div className="flex flex-wrap gap-1 mb-3">
                    {cake.is_vegan && <Chip label="Vegan" variant="green" />}
                    {cake.cake_options && (
                      <Chip label={`${cake.cake_options.lead_time_hours}h notice`} variant="gold" />
                    )}
                  </div>
                  <Link to={`/cakes/${cake.slug}`}>
                    <h3 className="font-display text-2xl text-text-primary hover:text-accent transition-colors mb-2">
                      {cake.name}
                    </h3>
                  </Link>
                  {cake.description && (
                    <p className="text-sm text-text-secondary leading-relaxed mb-4 line-clamp-2">
                      {cake.description}
                    </p>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="font-display text-2xl text-text-primary">From £{cake.price.toFixed(2)}</span>
                    <Button size="sm" onClick={() => setBuilderCake(cake)}>
                      Customise →
                    </Button>
                  </div>
                </div>
              </article>
            ))}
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
