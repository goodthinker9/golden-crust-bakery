import { Link, useParams } from 'react-router-dom';
import { useProduct } from '@/hooks/useProducts';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { Chip } from '@/components/ui/Chip';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { LazyImage } from '@/components/ui/LazyImage';

export default function CoffeeItemPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: coffee, isLoading, isError } = useProduct(slug ?? '');

  if (isLoading) {
    return (
      <PageTransition>
        <div className="max-w-4xl mx-auto px-4 py-16 grid md:grid-cols-2 gap-12">
          <Skeleton className="w-full aspect-square rounded-3xl" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-5/6" />
          </div>
        </div>
      </PageTransition>
    );
  }
  if (isError || !coffee) return <PageTransition><ErrorState /></PageTransition>;

  return (
    <PageTransition>
      <SEO title={coffee.name} description={coffee.description ?? undefined} image={coffee.image_url ?? undefined} />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <nav className="text-xs text-text-muted mb-8 flex gap-2" aria-label="Breadcrumb">
          <Link to="/coffee" className="hover:text-accent">Coffee</Link>
          <span>/</span>
          <span className="text-text-secondary">{coffee.name}</span>
        </nav>

        <div className="grid md:grid-cols-2 gap-12 items-start">
          <LazyImage
            src={coffee.image_url ?? 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80'}
            alt={coffee.name}
            width={800}
            height={800}
            className="w-full aspect-square rounded-3xl"
          />

          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-2">
              {coffee.is_vegan && <Chip label="Vegan" variant="green" />}
              {coffee.tags.map((t) => <Chip key={t} label={t} variant="muted" />)}
            </div>
            <h1 className="font-display text-4xl text-text-primary leading-tight">{coffee.name}</h1>
            {coffee.description && (
              <p className="text-text-secondary leading-relaxed">{coffee.description}</p>
            )}
            {coffee.allergens.length > 0 && (
              <div className="bg-cream-100 dark:bg-brown-800 rounded-xl p-4">
                <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-1">Contains</p>
                <p className="text-sm text-text-secondary capitalize">{coffee.allergens.join(' · ')}</p>
              </div>
            )}
            <div className="text-3xl font-display text-text-primary">£{coffee.price.toFixed(2)}</div>
            <p className="text-sm text-text-muted">Available at all three branches during opening hours.</p>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
