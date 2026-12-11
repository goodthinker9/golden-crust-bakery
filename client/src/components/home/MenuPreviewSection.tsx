import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useProducts, useCategories } from '@/hooks/useProducts';
import { useCart } from '@/store/cartStore';
import { useToast } from '@/components/ui/Toast';
import { useBranches } from '@/hooks/useBranches';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import type { Product, Category } from '@/types/api';

// Fallback transparent PNGs — pngimg.com CC4.0 licensed food cutouts
// Every image is a genuine transparent PNG — no white background box
const FALLBACK_PRODUCTS: Product[] = [
  {
    id: 'f1', category_id: 'pastries', name: 'Butter croissant', slug: 'butter-croissant',
    description: 'Three days of folding, 27 layers', price: 3.20,
    // Classic croissant — transparent, golden
    image_url: 'https://pngimg.com/uploads/croissant/croissant_PNG46700.png',
    allergens: ['Gluten', 'Milk', 'Egg'], tags: ['bestseller'], is_vegan: false,
    is_active: true, created_at: '', updated_at: '',
  },
  {
    id: 'f2', category_id: 'pastries', name: 'Cinnamon bun', slug: 'cardamom-morning-bun',
    description: 'Cardamom dough, pearl sugar', price: 3.50,
    // Knotted round bun seen from above — matches the reference plate photo exactly
    image_url: 'https://pngimg.com/uploads/bun/bun_PNG13772.png',
    allergens: ['Gluten', 'Milk', 'Egg'], tags: ['new'], is_vegan: false,
    is_active: true, created_at: '', updated_at: '',
  },
  {
    id: 'f3', category_id: 'treats', name: 'Sea salt cookie', slug: 'choc-chip-cookie',
    description: 'Dark chocolate, flaky salt', price: 2.80,
    // Single chocolate chip cookie
    image_url: 'https://pngimg.com/uploads/cookie/cookie_PNG13669.png',
    allergens: ['Gluten', 'Milk'], tags: [], is_vegan: true,
    is_active: true, created_at: '', updated_at: '',
  },
  {
    id: 'f4', category_id: 'pastries', name: 'Almond croissant', slug: 'almond-croissant',
    description: 'Twice baked, frangipane', price: 4.00,
    // Second croissant angle — slightly different shape
    image_url: 'https://pngimg.com/uploads/croissant/croissant_PNG46667.png',
    allergens: ['Gluten', 'Milk', 'Egg', 'Nuts'], tags: [], is_vegan: false,
    is_active: true, created_at: '', updated_at: '',
  },
  {
    id: 'f5', category_id: 'bread', name: 'Country sourdough', slug: 'country-sourdough',
    description: '36 hour ferment, dark crust', price: 6.50,
    // Round sourdough loaf
    image_url: 'https://pngimg.com/uploads/bread/bread_PNG2314.png',
    allergens: ['Gluten'], tags: [], is_vegan: true,
    is_active: true, created_at: '', updated_at: '',
  },
  {
    id: 'f6', category_id: 'cakes', name: 'Strawberry layer cake', slug: 'victoria-sponge-celebration',
    description: 'Vanilla sponge, jam and cream', price: 6.80,
    // Cake slice with strawberry on top
    image_url: 'https://pngimg.com/uploads/cake/cake_PNG96960.png',
    allergens: ['Gluten', 'Milk', 'Egg'], tags: [], is_vegan: false,
    is_active: true, created_at: '', updated_at: '',
  },
];

// Simulated "out of oven" times for demo products
const OVEN_TIMES: Record<string, string> = {
  'butter-croissant': '6:40',
  'cardamom-morning-bun': '7:10',
  'choc-chip-cookie': '8:20',
  'almond-croissant': '7:30',
  'country-sourdough': '5:50',
  'victoria-sponge-celebration': '9:00',
};

export default function MenuPreviewSection() {
  const { data: categories = [], isError: catError, refetch: refetchCat } = useCategories();
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  const { data: products = [], isLoading, isError, refetch } = useProducts({
    category: activeCategory || undefined,
  });
  const { data: branches = [] } = useBranches();
  const { addItem, branchId } = useCart();
  const { toast } = useToast();

  // Initialise default tab
  useEffect(() => {
    if (categories.length > 0 && !activeCategory) {
      setActiveCategory(categories[0]?.slug ?? '');
    }
  }, [categories, activeCategory]);

  // Use real data or fallback
  const displayProducts: Product[] = !isLoading && products.length > 0
    ? products.slice(0, 6)
    : !isLoading ? FALLBACK_PRODUCTS : [];

  // Set a default hovered product whenever list changes
  useEffect(() => {
    if (displayProducts.length > 0 && !activeProduct) {
      setActiveProduct(displayProducts[0]);
    }
  }, [displayProducts.length]);

  const plateImage = activeProduct?.image_url ?? displayProducts[0]?.image_url ?? '';

  function handleAdd(product: Product) {
    const branch = branches.find((b) => b.id === branchId) ?? branches[0];
    if (!branch) { toast('Choose a bakery first.', 'error'); return; }
    const result = addItem(
      { id: product.id, name: product.name, slug: product.slug, price: product.price, image_url: product.image_url },
      branch.id, branch.name
    );
    if (!result.ok) { toast(`Your box is set to ${result.existingBranch}.`, 'error'); return; }
    toast(`${product.name} added`, 'success');
  }

  // Category tabs — show all 6 from API, or fallback names
  const tabCats: Category[] = categories.length > 0
    ? (categories as Category[]).slice(0, 6)
    : [
        { id: 'all', name: 'All', slug: 'all', description: null, display_order: 0 },
      ];

  return (
    <section className="mp">
      <div className="mp__wrap">

        {/* ── Headline row ── */}
        <div className="mp__head">
          <div>
            <p className="section-eyebrow mb-2">07:00 — The menu</p>
            <h2 className="mp__title">
              Short menu.
              <em>Made this morning.</em>
            </h2>
          </div>
          <div className="mp__right-col">
            <p className="mp__sub">
              Six things done properly beat sixty done fast.
              Prices include tax.
            </p>
            <Link to="/menu" className="mp__full-btn">
              Full menu &amp; allergens <span aria-hidden>→</span>
            </Link>
          </div>
        </div>

        {catError && categories.length === 0 && (
          <div className="mb-6">
            <HomeDataNotice message="Menu couldn't be loaded." onRetry={() => { void refetchCat(); }} />
          </div>
        )}

        {/* ── Two-column layout ── */}
        <div className="mp__cols">

          {/* LEFT: white menu card */}
          <div className="mp__card">

            {/* Category tabs */}
            <div className="mp__tabs" role="tablist" aria-label="Menu categories">
              {tabCats.map((cat) => {
                const count = products.filter((p: Product) => p.category_id === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    role="tab"
                    aria-selected={activeCategory === cat.slug}
                    onClick={() => { setActiveCategory(cat.slug); setActiveProduct(null); }}
                    className={`mp__tab ${activeCategory === cat.slug ? 'mp__tab--active' : 'mp__tab--inactive'}`}
                  >
                    {cat.name} {String(count || displayProducts.length).padStart(2, '0')}
                  </button>
                );
              })}
            </div>

            {/* Product rows */}
            <div className="mp__rows" role="tabpanel">
              {isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="mp__row" style={{ gap: 0 }}>
                      <div style={{ flex: 1, height: '1rem', background: 'var(--color-cream-100)', borderRadius: 4 }} />
                    </div>
                  ))
                : isError && displayProducts.length === 0
                  ? <HomeDataNotice message="Menu couldn't load." onRetry={() => { void refetch(); }} />
                  : displayProducts.map((product, idx) => {
                      const isActive = activeProduct?.id === product.id;
                      const ovenTime = OVEN_TIMES[product.slug];
                      return (
                        <div
                          key={product.id}
                          className={`mp__row group ${isActive ? 'mp__row--active' : ''}`}
                          onMouseEnter={() => setActiveProduct(product)}
                          onClick={() => setActiveProduct(product)}
                        >
                          <div className="mp__row-body">
                            {/* Name ·····  Price */}
                            <div className="mp__row-top">
                              <Link
                                to={`/menu/${product.slug}`}
                                className="mp__row-name"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {product.name}
                              </Link>
                              <span className="mp__row-dots" aria-hidden />
                              <span className="mp__row-price">£{product.price.toFixed(2)}</span>
                            </div>

                            {/* Sub-line */}
                            <div className="mp__row-sub">
                              {product.description && (
                                <span className="mp__row-desc">
                                  {product.description.split('.')[0]}
                                </span>
                              )}
                              {ovenTime && (
                                <span className="mp__row-time">
                                  out of the oven {ovenTime}
                                </span>
                              )}
                              {/* Tags */}
                              {idx === 0 && (
                                <span className="mp__tag mp__tag--lastfew">Last few</span>
                              )}
                              {idx === 1 && (
                                <span className="mp__tag mp__tag--new">New</span>
                              )}
                              {product.is_vegan && (
                                <span className="mp__tag mp__tag--vegan">Vegan</span>
                              )}
                            </div>
                          </div>
                          {/* + Add button (shown on hover) */}
                          <button
                            onClick={(e) => { e.stopPropagation(); handleAdd(product); }}
                            className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-xs font-medium text-accent ml-3 self-start mt-0.5"
                            aria-label={`Add ${product.name}`}
                          >
                            + Add
                          </button>
                        </div>
                      );
                    })
              }
            </div>
          </div>

          {/* RIGHT: round plate with food PNG */}
          <div className="mp__plate-wrap hidden md:flex">

            {/* The plate */}
            <div className="mp__plate">
              <AnimatePresence mode="wait">
                {plateImage && (
                  <motion.img
                    key={plateImage}
                    src={plateImage}
                    alt={activeProduct?.name ?? 'Menu item'}
                    className="mp__plate-food"
                    initial={{ opacity: 0, scale: 0.88, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.88, y: -8 }}
                    transition={{ duration: 0.35, ease: [0.19, 1, 0.22, 1] }}
                    loading="lazy"
                    width={400}
                    height={320}
                  />
                )}
              </AnimatePresence>
            </div>

            {/* Detail card below plate */}
            {activeProduct && (
              <motion.div
                key={activeProduct.id + '-card'}
                className="mp__plate-card"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <span className="mp__plate-card-name">{activeProduct.name}</span>
                  <span className="mp__plate-card-price">£{activeProduct.price.toFixed(2)}</span>
                </div>
                {activeProduct.description && (
                  <p className="mp__plate-card-desc">
                    {activeProduct.description.split('.')[0]}.
                  </p>
                )}
                {activeProduct.allergens.length > 0 && (
                  <div className="mp__plate-card-allergens">
                    {activeProduct.allergens.slice(0, 4).map((a) => (
                      <span key={a} className="mp__allergen-chip">{a}</span>
                    ))}
                  </div>
                )}
                <Link to={`/menu/${activeProduct.slug}`} className="mp__plate-card-link">
                  See this one →
                </Link>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
