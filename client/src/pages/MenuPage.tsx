import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useProducts, useCategories } from '@/hooks/useProducts';
import { useBranches } from '@/hooks/useBranches';
import { useCart } from '@/store/cartStore';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { EditorialPageHero } from '@/components/layout/EditorialPageHero';
import { Chip } from '@/components/ui/Chip';
import { Button } from '@/components/ui/Button';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LazyImage } from '@/components/ui/LazyImage';
import { staggerContainer, staggerItem } from '@/lib/animations';
import type { Product } from '@/types/api';

const ALL_ALLERGENS = ['gluten', 'dairy', 'eggs', 'nuts', 'soya', 'sesame', 'peanuts', 'oats'];

export default function MenuPage() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [veganOnly, setVeganOnly] = useState(false);
  const [blockedAllergens, setBlockedAllergens] = useState<string[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [featuredProduct, setFeaturedProduct] = useState<Product | null>(null);
  const categoryBarRef = useRef<HTMLDivElement>(null);

  const { data: categories = [] } = useCategories();
  const { data: catalogProducts = [] } = useProducts();
  const { data: branches = [] } = useBranches();
  const { data: products = [], isLoading, isError, refetch } = useProducts({
    category: activeCategory === 'all' ? undefined : activeCategory,
    q: search || undefined,
    vegan: veganOnly || undefined,
    branch: selectedBranch || undefined,
  });
  const { addItem, branchId } = useCart();
  const { toast } = useToast();

  // Filter out blocked allergens client-side
  const filtered = products.filter((p: Product) =>
    blockedAllergens.length === 0 ||
    !p.allergens.some((a) => blockedAllergens.includes(a))
  );
  const activeFeature = filtered.find((p: Product) => p.id === featuredProduct?.id) ?? filtered[0];

  function toggleAllergen(a: string) {
    setBlockedAllergens((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );
  }

  function handleAdd(product: Product) {
    const branch = branches.find((b) => b.id === (selectedBranch || branchId)) ?? branches[0];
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
    <PageTransition>
      <SEO title="Menu" description="Browse our full menu of handcrafted breads, pastries, coffees and savoury items." />

      <EditorialPageHero
        eyebrow="07:00 — The menu"
        title={<>Everything we bake.<br /><em>Made today.</em></>}
        description="Browse the bakes, coffee and seasonal favourites. What is on the counter changes through the morning."
        image="https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1400&q=85"
        imageAlt="Freshly baked croissants from the bakery"
        stamp="Fresh from the oven"
        stampDetail="Baked in small batches each morning"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6">

        <div className="menu-page__heading">
          <div>
            <p className="section-eyebrow">From the counter</p>
            <h2 className="menu-page__title">Made this<br /><em>morning.</em></h2>
          </div>
          <p>
            A short list of what is ready today. Choose a category, then pick
            something for your box.
          </p>
        </div>

        {/* Filters row */}
        <div className="flex flex-col md:flex-row gap-3 mb-6">
          {/* Search */}
          <div className="relative flex-1 max-w-xs">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search the menu..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-border bg-surface text-text-primary text-sm placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent"
              aria-label="Search menu items"
            />
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-sm" aria-hidden>🔍</span>
          </div>

          {/* Branch filter */}
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="h-10 px-3 rounded-xl border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
            aria-label="Filter by branch"
          >
            <option value="">All branches</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>

          {/* Vegan toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={veganOnly}
              onChange={(e) => setVeganOnly(e.target.checked)}
              className="accent-accent w-4 h-4"
            />
            <span className="text-sm font-sans text-text-secondary">Vegan only</span>
          </label>
        </div>

        {/* Allergen filter */}
        <div className="flex flex-wrap gap-2 mb-8" role="group" aria-label="Exclude allergens">
          <span className="text-xs text-text-muted self-center mr-1">Exclude:</span>
          {ALL_ALLERGENS.map((a) => (
            <button
              key={a}
              onClick={() => toggleAllergen(a)}
              className={`px-3 py-1 rounded-pill text-xs font-sans font-medium border transition-colors ${
                blockedAllergens.includes(a)
                  ? 'bg-red-50 border-red-300 text-red-700 dark:bg-red-900/20 dark:border-red-700 dark:text-red-300'
                  : 'border-border text-text-muted hover:border-accent hover:text-accent'
              }`}
              aria-pressed={blockedAllergens.includes(a)}
            >
              {a}
            </button>
          ))}
        </div>

        {/* Sticky category nav */}
        <div
          ref={categoryBarRef}
          className="menu-page__category-bar sticky top-20 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-background/90 backdrop-blur-md mb-8"
        >
          <div className="flex gap-2 overflow-x-auto no-scrollbar" role="group" aria-label="Filter menu by category">
            <button
              onClick={() => setActiveCategory('all')}
              className={`menu-page__category shrink-0 ${
                activeCategory === 'all'
                  ? 'menu-page__category--active'
                  : ''
              }`}
              aria-pressed={activeCategory === 'all'}
            >
              All <span>{String(catalogProducts.length).padStart(2, '0')}</span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.slug)}
                className={`menu-page__category shrink-0 ${
                  activeCategory === cat.slug
                    ? 'menu-page__category--active'
                    : ''
                }`}
                aria-pressed={activeCategory === cat.slug}
              >
                {cat.name} <span>{String(catalogProducts.filter((product) => product.category_id === cat.id).length).padStart(2, '0')}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-16">
            {Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        ) : isError ? (
          <ErrorState onRetry={refetch} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="Nothing here"
            description="Try changing your filters or searching for something else."
            icon="🧁"
          />
        ) : (
          <div className="menu-page__catalog grid grid-cols-1 gap-10 pb-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)] lg:gap-16">
            <motion.div
              className="menu-page__items flex flex-col"
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
            >
              {filtered.map((product: Product) => (
                <motion.article
                  key={product.id}
                  variants={staggerItem}
                  onMouseEnter={() => setFeaturedProduct(product)}
                  onFocus={() => setFeaturedProduct(product)}
                  className={`menu-page__item group ${
                    activeFeature?.id === product.id ? 'menu-page__item--active' : ''
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <Link to={`/menu/${product.slug}`} aria-label={product.name}>
                          <h2 className="font-display text-xl font-bold leading-tight text-text-primary transition-colors group-hover:text-brown-700 md:text-2xl">
                            {product.name}
                          </h2>
                        </Link>
                        <span className="hidden min-w-5 flex-1 border-b border-dotted border-text-muted md:block" aria-hidden />
                        <span className="menu-page__price shrink-0 font-display text-lg font-bold tabular-nums text-text-primary">
                          £{product.price.toFixed(2)}
                        </span>
                      </div>
                      {product.description && (
                        <p className="mt-1 text-sm leading-relaxed text-text-secondary">
                          {product.description}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {product.is_vegan && <Chip label="Vegan" variant="green" size="sm" />}
                        {product.tags.slice(0, 2).map((tag) => <Chip key={tag} label={tag} variant="muted" size="sm" />)}
                        {product.allergens.length > 0 && (
                          <span className="text-xs text-text-muted">Contains {product.allergens.join(', ')}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-3 pt-1">
                      <Button size="sm" variant="outline" onClick={() => handleAdd(product)}>
                        + Add
                      </Button>
                    </div>
                  </div>
                </motion.article>
              ))}
            </motion.div>

            <AnimatePresence mode="wait">
              {activeFeature && (
                <motion.aside
                  key={activeFeature.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.3 }}
                  className="menu-page__feature order-first self-start lg:sticky lg:top-28 lg:order-last"
                >
                  <Link to={`/menu/${activeFeature.slug}`} className="group block">
                    <div className="menu-page__plate">
                      <span className="menu-page__plate-ring" aria-hidden />
                      <LazyImage
                        src={activeFeature.image_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=900&q=80'}
                        alt={activeFeature.name}
                        width={900}
                        height={900}
                        objectFit="contain"
                        className="menu-page__photo"
                      />
                    </div>
                    <div className="menu-page__receipt">
                      <div>
                        <p className="menu-page__receipt-eyebrow">On the counter today</p>
                        <h2>{activeFeature.name}</h2>
                        {activeFeature.description && <p>{activeFeature.description}</p>}
                      </div>
                      <span className="menu-page__receipt-price">£{activeFeature.price.toFixed(2)}</span>
                    </div>
                    <p className="menu-page__feature-link">See this one <span aria-hidden>→</span></p>
                  </Link>
                </motion.aside>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
