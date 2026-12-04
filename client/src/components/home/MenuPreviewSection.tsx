import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useProducts, useCategories } from '@/hooks/useProducts';
import { useCart } from '@/store/cartStore';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { LazyImage } from '@/components/ui/LazyImage';
import { useBranches } from '@/hooks/useBranches';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import type { Product, Category } from '@/types/api';

export default function MenuPreviewSection() {
  const {
    data: categories = [],
    isError: categoriesError,
    refetch: refetchCategories,
  } = useCategories();
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [hoveredProduct, setHoveredProduct] = useState<Product | null>(null);
  const {
    data: products = [],
    isLoading,
    isError: productsError,
    refetch: refetchProducts,
  } = useProducts({
    category: activeCategory || undefined,
  });
  const { data: branches = [] } = useBranches();
  const { addItem, branchId } = useCart();
  const { toast } = useToast();

  useEffect(() => {
    if (categories.length > 0 && !activeCategory) {
      setActiveCategory(categories[0]?.slug ?? '');
    }
  }, [categories, activeCategory]);

  const displayProducts = products.slice(0, 6);
  const plateImage =
    hoveredProduct?.image_url ??
    displayProducts[0]?.image_url ??
    'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=800&q=80';

  function handleAdd(product: Product) {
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

  return (
    <section className="py-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <p className="section-eyebrow mb-2">07:00 — The menu</p>

        <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-4 mb-12">
          <h2 className="section-title">
            Short menu.<br /><em>Made this morning.</em>
          </h2>
          <Link to="/menu" className="text-sm font-medium text-accent hover:underline shrink-0 self-end">
            Full menu &amp; allergens →
          </Link>
        </div>

        {categoriesError && categories.length === 0 && (
          <div className="mb-6">
            <HomeDataNotice
              message="Menu categories couldn't be loaded."
              onRetry={() => { void refetchCategories(); }}
            />
          </div>
        )}

        {/* Category tabs with counts */}
        <div className="menu-preview__tabs mb-10 flex gap-2 overflow-x-auto pb-1 no-scrollbar" role="tablist" aria-label="Menu categories">
          {(categories as Category[]).map((cat) => {
            const count = products.filter((p: Product) => p.category_id === cat.id).length;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.slug)}
                role="tab"
                aria-selected={activeCategory === cat.slug}
                className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-sans font-medium border transition-colors ${
                  activeCategory === cat.slug
                    ? 'bg-brown-900 text-cream-50 border-brown-900 dark:bg-cream-50 dark:text-brown-900 dark:border-cream-50'
                    : 'border-border text-text-secondary hover:border-accent hover:text-accent'
                }`}
              >
                {cat.name} <span className="tabular-nums opacity-60">{String(count).padStart(2, '0')}</span>
              </button>
            );
          })}
        </div>

        <div className="menu-preview__layout grid md:grid-cols-[1fr_380px] gap-10 items-start">
          {/* Product list */}
          <div className="menu-preview__menu-card flex flex-col divide-y divide-border">
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="py-5 flex gap-4">
                    <Skeleton className="h-5 flex-1" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                ))
              : productsError && displayProducts.length === 0
                ? <HomeDataNotice message="Menu items couldn't be loaded." onRetry={() => { void refetchProducts(); }} />
                : displayProducts.length === 0
                  ? <HomeDataNotice message="There are no menu items to show right now." />
                  : displayProducts.map((product: Product) => (
                  <div
                    key={product.id}
                    className="group flex items-start gap-4 py-4 cursor-pointer"
                    onMouseEnter={() => setHoveredProduct(product)}
                    onMouseLeave={() => setHoveredProduct(null)}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <Link
                          to={`/menu/${product.slug}`}
                          onFocus={() => setHoveredProduct(product)}
                          className="font-display text-lg text-text-primary transition-colors group-hover:text-accent"
                        >
                          {product.name}
                        </Link>
                        <span className="font-sans font-semibold text-text-primary tabular-nums text-sm shrink-0">
                          £{product.price.toFixed(2)}
                        </span>
                      </div>

                      {/* One-line description + out-time + tag chips (Fika-style) */}
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        {product.description && (
                          <span className="text-xs text-text-muted line-clamp-1 max-w-xs">
                            {product.description.split('.')[0]}
                          </span>
                        )}
                        {product.is_vegan && (
                          <span className="font-sans text-2xs italic text-emerald-600">Vegan</span>
                        )}
                        {product.tags.includes('bestseller') && (
                          <span className="font-sans text-2xs italic text-gold-500">New</span>
                        )}
                        {hoveredProduct?.id === product.id && product.allergens.length > 0 && (
                          <span className="text-2xs text-text-muted">
                            Contains {product.allergens.slice(0, 3).map(a => a.charAt(0).toUpperCase() + a.slice(1)).join(' · ')}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Hover actions */}
                    <div className="flex shrink-0 items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity pt-0.5">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleAdd(product); }}
                        className="text-xs text-accent font-medium hover:underline"
                        aria-label={`Add ${product.name} to box`}
                      >
                        + Add
                      </button>
                      <Link
                        to={`/menu/${product.slug}`}
                        className="text-xs text-text-muted hover:text-accent transition-colors"
                        onClick={(e) => e.stopPropagation()}
                      >
                        See this one →
                      </Link>
                    </div>
                  </div>
                  ))}
          </div>

          {/* Plate image with hover detail */}
          <div className="hidden md:block sticky top-24">
            <AnimatePresence mode="wait">
              <motion.div
                key={plateImage}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="menu-preview__plate relative aspect-square overflow-hidden shadow-card-hover"
              >
                <LazyImage
                  src={plateImage}
                  alt={hoveredProduct?.name ?? 'Menu item'}
                  width={760}
                  height={760}
                  className="w-full h-full"
                />
                {/* Allergens + See this one — appears on hover */}
                {hoveredProduct && (
                  <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-brown-900/80 to-transparent">
                    <p className="font-display text-cream-50 text-lg mb-1">{hoveredProduct.name}</p>
                    {hoveredProduct.allergens.length > 0 && (
                      <p className="font-sans text-xs text-cream-100/70 mb-3">
                        Contains {hoveredProduct.allergens.map(a => a.charAt(0).toUpperCase() + a.slice(1)).join(' · ')}
                      </p>
                    )}
                    <Link
                      to={`/menu/${hoveredProduct.slug}`}
                      className="font-sans text-xs font-medium text-gold-300 hover:text-gold-200 transition-colors"
                    >
                      See this one →
                    </Link>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* View all */}
        <div className="mt-10 text-center">
          <Link to="/menu">
            <Button variant="outline" size="lg">View full menu →</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
