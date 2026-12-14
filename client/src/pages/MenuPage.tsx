import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProducts, useCategories } from '@/hooks/useProducts';
import { useBranches } from '@/hooks/useBranches';
import { useCart } from '@/store/cartStore';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { cutoutForSlug } from '@/data/foodCutouts';
import type { Category, Product } from '@/types/api';

const ALL_ALLERGENS = ['gluten', 'dairy', 'eggs', 'nuts', 'soya', 'sesame', 'peanuts', 'oats'];

const ALLERGEN_LABEL: Record<string, string> = {
  gluten: 'No gluten',
  dairy: 'No milk',
  eggs: 'No eggs',
  nuts: 'No nuts',
  soya: 'No soya',
  sesame: 'No sesame',
  peanuts: 'No peanuts',
  oats: 'No oats',
};

// Big background-free photo that stands beside each category title.
const CATEGORY_IMAGE: Record<string, string> = {
  bread: '/images/bake/sourdough.webp',
  pastries: '/images/bake/croissant.webp',
  cakes: '/images/cakes/cake-strawberry-layer.webp',
  coffee: '/images/coffee/latte-cup.webp',
  savoury: '/images/bake/tart.webp',
  treats: '/images/bake/cookie.webp',
};

export default function MenuPage() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [veganOnly, setVeganOnly] = useState(false);
  const [blockedAllergens, setBlockedAllergens] = useState<string[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  // Which big cut-out shows: the category photo, or the bake under the pointer.
  const [hovered, setHovered] = useState<{ group: string; src: string } | null>(null);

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
  const filtered = products.filter(
    (p: Product) =>
      blockedAllergens.length === 0 || !p.allergens.some((a) => blockedAllergens.includes(a))
  );

  // One block per category, in the order the API gives them.
  const groups = useMemo(() => {
    const byCategory = new Map<string, Product[]>();
    for (const product of filtered) {
      const list = byCategory.get(product.category_id);
      if (list) list.push(product);
      else byCategory.set(product.category_id, [product]);
    }

    const known = new Set((categories as Category[]).map((cat) => cat.id));
    const ordered = (categories as Category[])
      .map((cat) => ({
        id: cat.id,
        slug: cat.slug,
        name: cat.name,
        products: byCategory.get(cat.id) ?? [],
      }))
      .filter((group) => group.products.length > 0);

    const rest = filtered.filter((product) => !known.has(product.category_id));
    if (rest.length > 0) {
      ordered.push({ id: 'more', slug: 'more', name: 'More from the counter', products: rest });
    }
    return ordered;
  }, [filtered, categories]);

  function toggleAllergen(a: string) {
    setBlockedAllergens((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  }

  function handleAdd(product: Product) {
    const branch = branches.find((b) => b.id === (selectedBranch || branchId)) ?? branches[0];
    if (!branch) {
      toast('No bakery is available for this order right now.', 'error');
      return;
    }
    const result = addItem(
      {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        image_url: product.image_url,
      },
      branch.id,
      branch.name
    );
    if (!result.ok) {
      toast(
        `Your box is set to ${result.existingBranch}. Remove its items before choosing another bakery.`,
        'error'
      );
      return;
    }
    toast(`${product.name} added to your box`, 'success');
  }

  return (
    <PageTransition>
      <SEO
        title="Menu"
        description="Browse our full menu of handcrafted breads, pastries, coffees and savoury items."
      />

      <div className="menu-page">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <header className="menu-page__heading">
            <div className="menu-page__title-block">
              <p className="menu-page__pill">
                <i aria-hidden>●</i> 07:00 — The menu
              </p>
              <h1 className="menu-page__title">
                The whole
                <br />
                <em>menu.</em>
              </h1>
            </div>
            <div className="menu-page__side">
              <p className="menu-page__intro">
                Everything we bake and pour, with prices and allergens. What is left at
                ten may be gone by twelve.
              </p>
              <p className="menu-page__count">
                <i aria-hidden>●</i> {filtered.length} on the menu
              </p>
            </div>
          </header>

          {/* Filters */}
          <div className="menu-page__filters">
            <div className="menu-page__filter-group menu-page__filter-group--search">
              <p className="menu-page__filter-label">Search the menu</p>
              <div className="menu-page__search">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder='Try "sourdough" or "oat"'
                  className="menu-page__input"
                  aria-label="Search menu items"
                />
                <span className="menu-page__search-icon" aria-hidden>
                  ⌕
                </span>
              </div>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="menu-page__select"
                aria-label="Filter by bakery"
              >
                <option value="">All bakeries</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="menu-page__filter-group">
              <p className="menu-page__filter-label">Show only</p>
              <div className="menu-page__toggles" role="group" aria-label="Show only">
                <label
                  className={`menu-page__toggle ${veganOnly ? 'menu-page__toggle--on' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={veganOnly}
                    onChange={(e) => setVeganOnly(e.target.checked)}
                    className="sr-only"
                  />
                  <span aria-hidden>▢</span> Vegan
                </label>
                {ALL_ALLERGENS.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => toggleAllergen(a)}
                    className={`menu-page__toggle ${
                      blockedAllergens.includes(a) ? 'menu-page__toggle--on' : ''
                    }`}
                    aria-pressed={blockedAllergens.includes(a)}
                  >
                    <span aria-hidden>▢</span> {ALLERGEN_LABEL[a] ?? a}
                  </button>
                ))}
              </div>
            </div>

            <div className="menu-page__filter-group">
              <p className="menu-page__filter-label">Jump to</p>
              <div className="menu-page__toggles" role="group" aria-label="Jump to a category">
                <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className={`menu-page__jump ${
                    activeCategory === 'all' ? 'menu-page__jump--active' : ''
                  }`}
                  aria-pressed={activeCategory === 'all'}
                >
                  All <span>{String(catalogProducts.length).padStart(2, '0')}</span>
                </button>
                {(categories as Category[]).map((cat) => (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.slug)}
                    className={`menu-page__jump ${
                      activeCategory === cat.slug ? 'menu-page__jump--active' : ''
                    }`}
                    aria-pressed={activeCategory === cat.slug}
                  >
                    {cat.name}{' '}
                    <span>
                      {String(
                        catalogProducts.filter((product) => product.category_id === cat.id).length
                      ).padStart(2, '0')}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Category blocks */}
          {isLoading ? (
            <div className="menu-page__loading" aria-hidden>
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="menu-page__loading-block" />
              ))}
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
            <div className="menu-groups">
              {groups.map((group, index) => {
                const baseImage =
                  CATEGORY_IMAGE[group.slug] ?? cutoutForSlug(group.products[0]?.slug, index);
                // Hovering a menu line swaps the big photo to that bake.
                const photo =
                  hovered?.group === group.id ? hovered.src : baseImage;
                return (
                <section
                  key={group.id}
                  className={`menu-group ${index % 2 === 1 ? 'menu-group--flip' : ''}`}
                >
                  <div className="menu-group__label">
                    <h2 className="menu-group__title">
                      {group.name}
                      <sup aria-hidden>{String(group.products.length).padStart(2, '0')}</sup>
                    </h2>
                    {/* Background-free cut-out: the food sits on the page. */}
                    <img
                      key={photo}
                      className="menu-group__photo"
                      src={photo}
                      alt=""
                      aria-hidden="true"
                      width={520}
                      height={440}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>

                  <ul
                    className="menu-group__list"
                    onMouseLeave={() => setHovered(null)}
                  >
                    {group.products.map((product, productIndex) => (
                      <li
                        key={product.id}
                        className="menu-group__row"
                        onMouseEnter={() =>
                          setHovered({
                            group: group.id,
                            src: cutoutForSlug(product.slug, productIndex),
                          })
                        }
                        onFocus={() =>
                          setHovered({
                            group: group.id,
                            src: cutoutForSlug(product.slug, productIndex),
                          })
                        }
                      >
                        <div className="menu-group__row-main">
                          <Link to={`/menu/${product.slug}`} className="menu-group__name">
                            {product.name}
                          </Link>
                          {product.description && (
                            <p className="menu-group__desc">{product.description}</p>
                          )}
                          <p className="menu-group__meta">
                            {product.is_vegan && <span>Vegan</span>}
                            {product.tags
                              .filter((tag) => !(product.is_vegan && tag === 'vegan'))
                              .slice(0, 2)
                              .map((tag) => (
                                <span key={tag}>{tag}</span>
                              ))}
                            {product.allergens.length > 0 && (
                              <span>Contains {product.allergens.join(', ')}</span>
                            )}
                          </p>
                        </div>
                        <span className="menu-group__price">£{product.price.toFixed(2)}</span>
                        <button
                          type="button"
                          className="menu-group__add"
                          onClick={() => handleAdd(product)}
                          aria-label={`Add ${product.name} to your box`}
                        >
                          + Add
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
