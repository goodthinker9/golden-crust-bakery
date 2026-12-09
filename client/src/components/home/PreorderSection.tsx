import { Link } from 'react-router-dom';
import { m } from 'framer-motion';
import { useProducts } from '@/hooks/useProducts';
import { useBranches } from '@/hooks/useBranches';
import { useCart } from '@/store/cartStore';
import { useToast } from '@/components/ui/Toast';
import { Skeleton } from '@/components/ui/Skeleton';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import type { Product, Branch } from '@/types/api';

export default function PreorderSection() {
  const { data: products = [], isLoading: productsLoading, isError: productsError, refetch: refetchProducts } = useProducts({ category: 'pastries' });
  const { data: branches = [], isLoading: branchesLoading, isError: branchesError, refetch: refetchBranches } = useBranches();
  const { items, addItem, updateQty, total, branchId, setBranch, pickupTime, setPickupTime, clearCart } = useCart();
  const { toast } = useToast();

  const display = (products as Product[]).slice(0, 6);
  const cartCount = items.reduce((sum, item) => sum + item.quantity, 0);

  function handleAdd(product: Product) {
    const branch = (branches as Branch[]).find((item) => item.id === branchId) ?? (branches as Branch[])[0];
    if (!branch) {
      toast('Choose a bakery before adding items.', 'error');
      return;
    }

    const result = addItem(
      { id: product.id, name: product.name, slug: product.slug, price: product.price, image_url: product.image_url },
      branch.id,
      branch.name
    );
    if (!result.ok) {
      toast(`Your box is set to ${result.existingBranch}.`, 'error');
      return;
    }

    if (!branchId) setBranch(branch.id, branch.name);
    toast(`${product.name} added to your box`, 'success');
  }

  return (
    <section className="preorder-section">
      <div className="preorder-section__inner">
        <div className="preorder-section__heading">
          <div>
            <p className="section-eyebrow mb-3">12:00 — Pre-order</p>
            <h2 className="section-title">
              Pack a box<br /><em>for the morning.</em>
            </h2>
          </div>
          <p>Pick your bakes, choose a bakery and set a collection time for your box.</p>
        </div>

        <div className="preorder-section__layout">
          <div>
            <p className="preorder-section__label">Tap a bake to put it in the box</p>
            {productsLoading ? (
              <div className="preorder-section__items">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="preorder-item preorder-item--loading">
                    <Skeleton className="h-24 w-full rounded-lg" />
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                ))}
              </div>
            ) : productsError && display.length === 0 ? (
              <HomeDataNotice message="Pastries couldn't be loaded." onRetry={() => { void refetchProducts(); }} />
            ) : display.length === 0 ? (
              <HomeDataNotice message="No pastries available right now." />
            ) : (
              <div className="preorder-section__items">
                {display.map((product) => {
                  const inCart = items.find((item) => item.product.id === product.id);
                  return (
                    <m.button
                      key={product.id}
                      type="button"
                      onClick={() => handleAdd(product)}
                      className="preorder-item"
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.98 }}
                      aria-label={`Add ${product.name} to the box, £${product.price.toFixed(2)}`}
                    >
                      <span className="preorder-item__image">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt=""
                            width={250}
                            height={200}
                            loading="lazy"
                            decoding="async"
                          />
                        ) : <span aria-hidden />}
                      </span>
                      <span className="preorder-item__name">{product.name}</span>
                      <span className="preorder-item__price">
                        £{product.price.toFixed(2)}
                        {inCart && <b aria-label={`${inCart.quantity} in box`}> · {inCart.quantity}</b>}
                      </span>
                    </m.button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="preorder-panel">
            <div className="preorder-panel__controls">
              <div>
                <p className="preorder-section__label">Collect from</p>
                {branchesError && branches.length === 0 ? (
                  <HomeDataNotice message="Locations unavailable." onRetry={() => { void refetchBranches(); }} />
                ) : branchesLoading ? (
                  <div className="flex gap-2">
                    {[1, 2, 3].map((index) => <Skeleton key={index} className="h-9 flex-1" />)}
                  </div>
                ) : (
                  <div className="preorder-panel__choices">
                    {(branches as Branch[]).map((branch) => (
                      <button
                        key={branch.id}
                        type="button"
                        onClick={() => {
                          if (items.length > 0 && branchId && branchId !== branch.id) {
                            toast('Clear your box to change branch.', 'info');
                            return;
                          }
                          setBranch(branch.id, branch.name);
                        }}
                        className={branchId === branch.id ? 'preorder-choice preorder-choice--active' : 'preorder-choice'}
                        aria-pressed={branchId === branch.id}
                      >
                        {branch.name.replace('Golden Crust – ', '')}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="preorder-section__label">Ready at</p>
                <div className="preorder-panel__choices">
                  {['07:00', '08:00', '09:00'].map((time) => (
                    <button
                      key={time}
                      type="button"
                      onClick={() => setPickupTime(time)}
                      className={pickupTime === time ? 'preorder-choice preorder-choice--active' : 'preorder-choice'}
                      aria-pressed={pickupTime === time}
                    >
                      {time}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="preorder-box" aria-label="Your bakery box">
              <div className="preorder-box__lid" aria-hidden="true" />
              <div className="preorder-box__inside">
                {items.length > 0 ? (
                  <ul className="preorder-box__list">
                    {items.map((item) => (
                      <li key={item.product.id}>
                        {item.product.image_url && (
                          <img
                            src={item.product.image_url}
                            alt=""
                            width={48}
                            height={48}
                            loading="lazy"
                            decoding="async"
                          />
                        )}
                        <span className="preorder-box__item-name">{item.product.name}</span>
                        <span className="preorder-box__quantity">
                          <button
                            type="button"
                            onClick={() => updateQty(item.product.id, item.quantity - 1)}
                            aria-label={`Remove one ${item.product.name}`}
                          >
                            −
                          </button>
                          {item.quantity}
                          <button
                            type="button"
                            onClick={() => updateQty(item.product.id, item.quantity + 1)}
                            aria-label={`Add one ${item.product.name}`}
                          >
                            +
                          </button>
                        </span>
                        <span className="preorder-box__line-total">
                          £{(item.product.price * item.quantity).toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="preorder-box__empty">Nothing in here yet</p>
                )}
              </div>
              <div className="preorder-box__footer">
                <span>{cartCount} in the box · {pickupTime}</span>
                <strong>£{total().toFixed(2)}</strong>
                {items.length > 0 ? (
                  <div className="preorder-box__actions">
                    <Link to="/order">Pre-order this box <span aria-hidden>→</span></Link>
                    <button type="button" onClick={clearCart}>Clear box</button>
                  </div>
                ) : (
                  <Link to="/menu" className="preorder-box__browse">Browse the menu <span aria-hidden>→</span></Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
