import { Link, useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useProduct, useProducts } from '@/hooks/useProducts';
import { useBranches } from '@/hooks/useBranches';
import { useCart } from '@/store/cartStore';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { Chip } from '@/components/ui/Chip';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { LazyImage } from '@/components/ui/LazyImage';
import { fadeUp } from '@/lib/animations';

export default function MenuItemPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { data: product, isLoading, isError } = useProduct(slug ?? '');
  const { data: related = [] } = useProducts({ category: product?.categories?.slug });
  const { data: branches = [] } = useBranches();
  const { addItem, branchId } = useCart();
  const { toast } = useToast();

  function handleAdd() {
    if (!product) return;
    const branch = branches.find((b) => b.id === branchId) ?? branches[0];
    if (!branch) {
      toast('No bakery is available for this order right now.', 'error');
      return;
    }
    const result = addItem(
      { id: product.id, name: product.name, slug: product.slug, price: product.price, image_url: product.image_url },
      branch.id,
      branch.name
    );
    if (!result.ok) {
      toast(`Your box is set to ${result.existingBranch}. Remove its items before choosing another bakery.`, 'error');
      return;
    }
    toast(`${product.name} added to your box`, 'success');
  }

  if (isLoading) {
    return (
      <PageTransition>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 grid md:grid-cols-2 gap-12">
          <Skeleton className="w-full aspect-square rounded-3xl" />
          <div className="flex flex-col gap-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-5/6" />
            <Skeleton className="h-12 w-32 mt-4" />
          </div>
        </div>
      </PageTransition>
    );
  }

  if (isError || !product) {
    return (
      <PageTransition>
        <div className="max-w-4xl mx-auto px-4 py-16">
          <ErrorState onRetry={() => navigate(-1)} title="Product not found" message="This item may no longer be available." />
        </div>
      </PageTransition>
    );
  }

  const relatedItems = related.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <PageTransition>
      <SEO
        title={product.name}
        description={product.description ?? undefined}
        image={product.image_url ?? undefined}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        {/* Breadcrumb */}
        <nav className="text-xs text-text-muted mb-8 flex gap-2" aria-label="Breadcrumb">
          <Link to="/menu" className="hover:text-accent transition-colors">Menu</Link>
          <span>/</span>
          {product.categories && (
            <>
              <Link to={`/menu`} className="hover:text-accent transition-colors capitalize">{product.categories.name}</Link>
              <span>/</span>
            </>
          )}
          <span className="text-text-secondary">{product.name}</span>
        </nav>

        <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
          {/* Image */}
          <motion.div variants={fadeUp} initial="hidden" animate="visible">
            <LazyImage
              src={product.image_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=800&q=80'}
              alt={product.name}
              width={800}
              height={800}
              className="w-full aspect-square rounded-[2rem] shadow-card-hover"
            />
          </motion.div>

          {/* Info */}
          <motion.div variants={fadeUp} initial="hidden" animate="visible" className="flex flex-col gap-6">
            <div className="flex flex-wrap gap-2">
              {product.is_vegan && <Chip label="Vegan" variant="green" />}
              {product.tags.map((t) => <Chip key={t} label={t} variant="muted" />)}
            </div>

            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">
              {product.categories?.name ?? 'Fresh from the bakery'}
            </p>
            <h1 className="font-display text-5xl md:text-6xl text-text-primary leading-[0.95] tracking-tight">
              {product.name}
            </h1>

            {product.description && (
              <p className="text-text-secondary leading-relaxed">{product.description}</p>
            )}

            {product.allergens.length > 0 && (
              <div className="rounded-2xl border border-border bg-cream-100 p-5 dark:bg-brown-800">
                <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-1">Contains</p>
                <p className="text-sm text-text-secondary capitalize">{product.allergens.join(' · ')}</p>
              </div>
            )}

            {/* Branch availability */}
            {branches.length > 0 && (
              <div>
                <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-2">
                  Available at
                </p>
                <div className="flex flex-wrap gap-2">
                  {branches.map((b) => (
                    <Chip key={b.id} label={b.name.replace('Golden Crust – ', '')} variant="default" />
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 border-t border-border pt-5">
              <span className="font-display text-4xl text-text-primary">£{product.price.toFixed(2)}</span>
              <Button size="lg" onClick={handleAdd} magnetic>Add to box</Button>
            </div>
          </motion.div>
        </div>

        {/* Related */}
        {relatedItems.length > 0 && (
          <section className="mt-20 border-t border-border pt-12">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">Keep exploring</p>
            <h2 className="font-display text-3xl text-text-primary mb-8 md:text-4xl">You might also like.</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {relatedItems.map((p) => (
                <Link key={p.id} to={`/menu/${p.slug}`} className="group">
                  <LazyImage
                    src={p.image_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400&q=70'}
                    alt={p.name}
                    width={400}
                    height={400}
                    className="w-full aspect-square rounded-2xl group-hover:opacity-90 transition-opacity"
                  />
                  <p className="mt-2 text-sm font-sans font-medium text-text-primary group-hover:text-accent transition-colors">{p.name}</p>
                  <p className="text-sm text-text-muted">£{p.price.toFixed(2)}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </PageTransition>
  );
}
