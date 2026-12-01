import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useProducts, useCategories } from '@/hooks/useProducts';
import { useBranches } from '@/hooks/useBranches';
import { useCart } from '@/store/cartStore';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { SectionHeader } from '@/components/ui/SectionHeader';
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
  const categoryBarRef = useRef<HTMLDivElement>(null);

  const { data: categories = [] } = useCategories();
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

  function toggleAllergen(a: string) {
    setBlockedAllergens((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );
  }

  function handleAdd(product: Product) {
    const branch = branches.find((b) => b.id === (selectedBranch || branchId)) ?? branches[0];
    if (!branch) return;
    addItem(
      { id: product.id, name: product.name, slug: product.slug, price: product.price, image_url: product.image_url },
      branch.id,
      branch.name
    );
    toast(`${product.name} added to your box`, 'success');
  }

  return (
    <PageTransition>
      <SEO title="Menu" description="Browse our full menu of handcrafted breads, pastries, coffees and savoury items." />

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="pt-10 pb-8">
          <SectionHeader
            eyebrow="Baked fresh daily"
            title="The menu"
            subtitle="Everything we make. Subject to availability at your branch."
          />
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
          className="sticky top-16 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-background/90 backdrop-blur-md border-b border-border mb-8"
        >
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveCategory('all')}
              className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-sans font-medium transition-colors ${
                activeCategory === 'all'
                  ? 'bg-brown-900 text-cream-50 dark:bg-cream-50 dark:text-brown-900'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.slug)}
                className={`shrink-0 px-4 py-1.5 rounded-full text-sm font-sans font-medium transition-colors ${
                  activeCategory === cat.slug
                    ? 'bg-brown-900 text-cream-50 dark:bg-cream-50 dark:text-brown-900'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {cat.name}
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
          <motion.div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-16"
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            {filtered.map((product: Product) => (
              <motion.article
                key={product.id}
                variants={staggerItem}
                className="bg-surface rounded-2xl border border-border overflow-hidden shadow-card hover:shadow-card-hover transition-shadow duration-300 flex flex-col"
              >
                <Link to={`/menu/${product.slug}`} aria-label={product.name}>
                  <LazyImage
                    src={product.image_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=70'}
                    alt={product.name}
                    width={600}
                    height={400}
                    className="w-full aspect-[4/3]"
                  />
                </Link>
                <div className="p-4 flex flex-col gap-2 flex-1">
                  <div className="flex flex-wrap gap-1">
                    {product.is_vegan && <Chip label="Vegan" variant="green" />}
                    {product.tags.slice(0, 2).map((t) => <Chip key={t} label={t} variant="muted" />)}
                  </div>
                  <Link to={`/menu/${product.slug}`}>
                    <h3 className="font-display text-lg text-text-primary hover:text-accent transition-colors leading-tight">
                      {product.name}
                    </h3>
                  </Link>
                  {product.description && (
                    <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  )}
                  {product.allergens.length > 0 && (
                    <p className="text-2xs text-text-muted">Contains: {product.allergens.join(', ')}</p>
                  )}
                  <div className="flex items-center justify-between mt-auto pt-2">
                    <span className="font-display text-xl text-text-primary">£{product.price.toFixed(2)}</span>
                    <Button size="sm" variant="outline" onClick={() => handleAdd(product)}>
                      + Add to box
                    </Button>
                  </div>
                </div>
              </motion.article>
            ))}
          </motion.div>
        )}
      </div>
    </PageTransition>
  );
}
