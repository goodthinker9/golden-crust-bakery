import { Link, useParams, useNavigate } from 'react-router-dom';
import { useProduct, useProducts } from '@/hooks/useProducts';
import { useBranches } from '@/hooks/useBranches';
import { useCart } from '@/store/cartStore';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { cutoutForSlug } from '@/data/foodCutouts';
import PreorderSection from '@/components/home/PreorderSection';
import type { Product } from '@/types/api';

// Drinks that sit beside the bake. All are cut-outs with no background.
const DRINK_IMAGES = [
  '/images/coffee/latte-cup.webp',
  '/images/coffee/flat-white.webp',
  '/images/coffee/espresso.webp',
  '/images/coffee/filter-cup.webp',
];

export default function MenuItemPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { data: product, isLoading, isError } = useProduct(slug ?? '');
  const { data: related = [] } = useProducts({ category: product?.categories?.slug });
  const { data: coffee = [] } = useProducts({ category: 'coffee' });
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
          <ErrorState
            onRetry={() => navigate(-1)}
            title="Product not found"
            message="This item may no longer be available."
          />
        </div>
      </PageTransition>
    );
  }

  const relatedItems = related.filter((p) => p.id !== product.id).slice(0, 3);
  const drinks = (coffee as Product[]).filter((p) => p.id !== product.id).slice(0, 3);
  const photo = cutoutForSlug(product.slug, 0);
  const tags = product.tags.filter((tag) => !(product.is_vegan && tag === 'vegan'));

  return (
    <PageTransition>
      <SEO
        title={product.name}
        description={product.description ?? undefined}
        image={product.image_url ?? undefined}
      />

      <div className="item-page">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <nav className="item-page__crumbs" aria-label="Breadcrumb">
            <Link to="/menu">Menu</Link>
            <span aria-hidden>/</span>
            {product.categories && (
              <>
                <Link to="/menu">{product.categories.name}</Link>
                <span aria-hidden>/</span>
              </>
            )}
            <span className="item-page__crumbs-current">{product.name}</span>
          </nav>

          {/* Big title with the bake floating beside it */}
          <header className="item-page__hero">
            <div className="item-page__title-block">
              <p className="item-page__eyebrow">07:00 — Fresh from the oven</p>
              <h1 className="item-page__title">{product.name}</h1>
            </div>
            <img
              className="item-page__photo"
              src={photo}
              alt={product.name}
              width={820}
              height={820}
              decoding="async"
              fetchPriority="high"
            />
          </header>

          <div className="item-page__body">
            {/* What it is */}
            <div className="item-page__meta">
              <div className="item-page__tags">
                {product.is_vegan && <span className="item-page__tag item-page__tag--green">Vegan</span>}
                {tags.map((tag) => (
                  <span key={tag} className="item-page__tag">
                    {tag}
                  </span>
                ))}
                <span className="item-page__tag item-page__tag--gold">
                  <i aria-hidden>●</i> Out of the oven 07:30
                </span>
              </div>

              {product.description && <p className="item-page__desc">{product.description}</p>}

              <dl className="item-page__facts">
                <div>
                  <dt>Category</dt>
                  <dd>{product.categories?.name ?? 'Bakery'}</dd>
                </div>
                <div>
                  <dt>Collection from</dt>
                  <dd>07:00, until sold out</dd>
                </div>
                <div>
                  <dt>Baked at</dt>
                  <dd>
                    {branches.map((b) => b.name.replace('Golden Crust – ', '')).join(' · ') ||
                      'All bakeries'}
                  </dd>
                </div>
              </dl>

              {product.allergens.length > 0 && (
                <div className="item-page__allergens">
                  <span className="item-page__allergens-label">Contains</span>
                  {product.allergens.map((allergen) => (
                    <span key={allergen} className="item-page__allergen">
                      {allergen}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Price + action card */}
            <aside className="item-page__buy">
              <p className="item-page__buy-label">Price</p>
              <p className="item-page__price">£{product.price.toFixed(2)}</p>
              <p className="item-page__buy-note">Pay in the shop when you collect.</p>
              <Button size="lg" onClick={handleAdd} magnetic className="item-page__add">
                Add to your order
              </Button>
              <Link to="/menu" className="item-page__back">
                Back to the menu
              </Link>
            </aside>
          </div>
        </div>

        {/* Goes well with */}
        {drinks.length > 0 && (
          <section className="item-pair">
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <div className="item-pair__head">
                <h2 className="item-pair__title">
                  Goes well
                  <br />
                  <em>with.</em>
                </h2>
                <p>What the regulars order next to it.</p>
              </div>

              <div className="item-pair__grid">
                {drinks.map((drink, index) => (
                  <Link key={drink.id} to={`/menu/${drink.slug}`} className="item-pair__card">
                    <img
                      src={DRINK_IMAGES[index % DRINK_IMAGES.length]}
                      alt=""
                      width={300}
                      height={260}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="item-pair__name">{drink.name}</span>
                    <span className="item-pair__foot">
                      <span>£{drink.price.toFixed(2)}</span>
                      <small>Contains {drink.allergens.join(', ') || 'no allergens'}</small>
                    </span>
                  </Link>
                ))}
              </div>

              {relatedItems.length > 0 && (
                <div className="item-pair__rows">
                  {relatedItems.slice(0, 2).map((item) => (
                    <Link key={item.id} to={`/menu/${item.slug}`} className="item-pair__row">
                      <span>{item.name}</span>
                      <small>£{item.price.toFixed(2)}</small>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      <PreorderSection />
    </PageTransition>
  );
}
