import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useProduct } from '@/hooks/useProducts';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { Chip } from '@/components/ui/Chip';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { LazyImage } from '@/components/ui/LazyImage';
import { CakeMiniBuilder } from '@/components/features/CakeMiniBuilder';

export default function CakeItemPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: cake, isLoading, isError } = useProduct(slug ?? '');
  const [showBuilder, setShowBuilder] = useState(false);

  if (isLoading) {
    return (
      <PageTransition>
        <div className="max-w-5xl mx-auto px-4 py-16 grid md:grid-cols-2 gap-12">
          <Skeleton className="w-full aspect-[4/3] rounded-3xl" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-12 w-40 mt-4" />
          </div>
        </div>
      </PageTransition>
    );
  }
  if (isError || !cake) return <PageTransition><ErrorState /></PageTransition>;

  return (
    <PageTransition>
      <SEO title={cake.name} description={cake.description ?? undefined} image={cake.image_url ?? undefined} />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <nav className="text-xs text-text-muted mb-8 flex gap-2" aria-label="Breadcrumb">
          <Link to="/cakes" className="hover:text-accent">Cakes</Link>
          <span>/</span>
          <span className="text-text-secondary">{cake.name}</span>
        </nav>

        <div className="grid md:grid-cols-2 gap-12 items-start">
          <LazyImage
            src={cake.image_url ?? 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=800&q=80'}
            alt={cake.name}
            width={800}
            height={600}
            className="w-full aspect-[4/3] rounded-3xl"
          />

          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-2">
              {cake.is_vegan && <Chip label="Vegan" variant="green" />}
              {cake.cake_options && <Chip label={`${cake.cake_options.lead_time_hours}h notice`} variant="gold" />}
            </div>

            <h1 className="font-display text-4xl text-text-primary leading-tight">{cake.name}</h1>
            {cake.description && (
              <p className="text-text-secondary leading-relaxed">{cake.description}</p>
            )}

            {/* Sizes preview */}
            {cake.cake_options?.sizes && (
              <div>
                <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-2">Sizes</p>
                <div className="flex flex-wrap gap-2">
                  {cake.cake_options.sizes.map((s) => (
                    <span key={s.label} className="px-3 py-1 rounded-xl border border-border text-sm text-text-secondary">
                      {s.label} {s.price_addition > 0 && `(+£${s.price_addition})`}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {cake.allergens.length > 0 && (
              <div className="bg-cream-100 dark:bg-brown-800 rounded-xl p-4">
                <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-1">Contains</p>
                <p className="text-sm text-text-secondary capitalize">{cake.allergens.join(' · ')}</p>
              </div>
            )}

            <div className="flex items-center gap-4 mt-2">
              <span className="font-display text-4xl text-text-primary">From £{cake.price.toFixed(2)}</span>
              <button
                onClick={() => setShowBuilder(true)}
                className="inline-flex items-center gap-2 px-6 h-11 bg-accent text-cream-50 rounded-xl font-sans font-medium text-sm hover:bg-accent-hover transition-colors"
              >
                Customise & order
              </button>
            </div>

            <p className="text-xs text-text-muted">
              Pickup only from our Marylebone and Notting Hill branches.
              Contact us to discuss delivery.
            </p>
          </div>
        </div>
      </div>

      {showBuilder && <CakeMiniBuilder cake={cake} onClose={() => setShowBuilder(false)} />}
    </PageTransition>
  );
}
