import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useProducts, useCategories } from '@/hooks/useProducts';
import { useCart } from '@/store/cartStore';
import { useToast } from '@/components/ui/Toast';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Chip } from '@/components/ui/Chip';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { LazyImage } from '@/components/ui/LazyImage';
import { useBranches } from '@/hooks/useBranches';
import type { Product, Category } from '@/types/api';

export default function MenuPreviewSection() {
  const { data: categories = [] } = useCategories();
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [hoveredProduct, setHoveredProduct] = useState<Product | null>(null);
  const { data: products = [], isLoading } = useProducts({
    category: activeCategory || undefined,
  });
  const { data: branches = [] } = useBranches();
  const { addItem, branchId } = useCart();
  const { toast } = useToast();

  // Set default category once loaded
  if (categories.length > 0 && !activeCategory) {
    setActiveCategory(categories[0]?.slug ?? '');
  }

  const displayProducts = products.slice(0, 6);
  const plateImage =
    hoveredProduct?.image_url ??
    displayProducts[0]?.image_url ??
    'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=800&q=80';

  function handleAdd(product: Product) {
    const branch = branches.find((b) => b.id === branchId) ?? branches[0];
    if (!branch) return;
    addItem(
      { id: product.id, name: product.name, slug: product.slug, price: product.price, image_url: product.image_url },
      branch.id,
      branch.name
    );
    toast(`${product.name} added to your box`, 'success');
  }

  return (
    <section className="py-20 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          eyebrow="Everything we make"
          title="The menu"
          subtitle="Hover a row to see it. Click to explore further."
          className="mb-10"
        />

        {/* Category tabs */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar mb-10 pb-1">
          {(categories as Category[]).map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.slug)}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-sans font-medium border transition-colors ${
                activeCategory === cat.slug
                  ? 'bg-brown-900 text-cream-50 border-brown-900 dark:bg-cream-50 dark:text-brown-900 dark:border-cream-50'
                  : 'border-border text-text-secondary hover:border-accent hover:text-accent'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-[1fr_380px] gap-10 items-start">
          {/* Product list */}
          <div className="flex flex-col divide-y divide-border">
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="py-5 flex gap-4">
                    <Skeleton className="h-5 flex-1" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                ))
              : displayProducts.map((product: Product) => (
                  <div
                    key={product.id}
                    className="py-4 flex items-center gap-4 group cursor-pointer"
                    onMouseEnter={() => setHoveredProduct(product)}
                    onMouseLeave={() => setHoveredProduct(null)}
                    onFocus={() => setHoveredProduct(product)}
                    onBlur={() => setHoveredProduct(null)}
                    tabIndex={0}
                    role="button"
                    aria-label={`View ${product.name}`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display text-lg text-text-primary group-hover:text-accent transition-colors">
                          {product.name}
                        </span>
                        {product.is_vegan && <Chip label="Vegan" variant="green" size="sm" />}
                      </div>
                      {hoveredProduct?.id === product.id && product.allergens.length > 0 && (
                        <p className="text-xs text-text-muted mt-0.5">
                          Contains: {product.allergens.join(', ')}
                        </p>
                      )}
                    </div>
                    <span className="font-sans font-semibold text-text-primary tabular-nums shrink-0">
                      £{product.price.toFixed(2)}
                    </span>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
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

          {/* Plate image */}
          <div className="hidden md:block sticky top-24">
            <AnimatePresence mode="wait">
              <motion.div
                key={plateImage}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="aspect-square rounded-3xl overflow-hidden shadow-card-hover"
              >
                <LazyImage
                  src={plateImage}
                  alt={hoveredProduct?.name ?? 'Menu item'}
                  width={760}
                  height={760}
                  className="w-full h-full"
                />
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
