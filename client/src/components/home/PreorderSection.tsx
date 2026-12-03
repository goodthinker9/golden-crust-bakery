import { Link } from 'react-router-dom';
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
  const cartCount = items.reduce((s, i) => s + i.quantity, 0);

  function handleAdd(product: Product) {
    const branch = (branches as Branch[]).find((b) => b.id === branchId) ?? (branches as Branch[])[0];
    if (!branch) { toast('Choose a bakery before adding items.', 'error'); return; }
    const result = addItem(
      { id: product.id, name: product.name, slug: product.slug, price: product.price, image_url: product.image_url },
      branch.id, branch.name
    );
    if (!result.ok) { toast(`Your box is set to ${result.existingBranch}.`, 'error'); return; }
    if (!branchId) setBranch(branch.id, branch.name);
  }

  return (
    <section className="bg-brown-900 text-cream-50 py-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">

        <p className="text-xs font-semibold uppercase tracking-widest text-brown-400 mb-2">12:00 — Pre-order</p>

        <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-4 mb-12">
          <h2 className="font-display text-5xl md:text-6xl text-cream-50 leading-none tracking-tight">
            Pack a box<br /><em>for the morning.</em>
          </h2>
          <p className="text-sm text-brown-400 md:text-right md:max-w-xs">
            Order before 8 pm, collect from 7 am. Pay in the branch when you arrive.
          </p>
        </div>

        <div className="grid md:grid-cols-[1fr_280px] gap-10 items-start">

          {/* Item tap list — Fika style: text rows on dark */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brown-500 mb-4">
              Tap a bake to put it in the box
            </p>

            {productsLoading ? (
              <div className="flex flex-col divide-y divide-brown-800">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="py-4 flex gap-4">
                    <Skeleton className="h-5 w-32 bg-brown-800" />
                    <Skeleton className="h-5 w-12 ml-auto bg-brown-800" />
                  </div>
                ))}
              </div>
            ) : productsError && display.length === 0 ? (
              <HomeDataNotice message="Pastries couldn't be loaded." onRetry={() => { void refetchProducts(); }} />
            ) : display.length === 0 ? (
              <HomeDataNotice message="No pastries available right now." />
            ) : (
              <div className="flex flex-col divide-y divide-brown-800">
                {display.map((product) => {
                  const inCart = items.find((i) => i.product.id === product.id);
                  return (
                    <button
                      key={product.id}
                      onClick={() => handleAdd(product)}
                      className="group flex items-center gap-3 py-4 text-left w-full hover:text-gold-400 transition-colors"
                    >
                      {product.image_url && (
                        <img src={product.image_url} alt="" loading="lazy"
                          className="w-10 h-10 rounded-lg object-cover shrink-0 opacity-70 group-hover:opacity-100 transition-opacity"
                        />
                      )}
                      <span className="font-display text-lg text-cream-100 group-hover:text-gold-300 transition-colors">
                        {product.name}
                      </span>
                      <span className="ml-auto font-sans text-sm text-brown-400 tabular-nums shrink-0">
                        £{product.price.toFixed(2)}
                      </span>
                      {inCart ? (
                        <span className="w-5 h-5 rounded-full bg-gold-400 text-brown-900 text-xs font-bold flex items-center justify-center shrink-0">
                          {inCart.quantity}
                        </span>
                      ) : (
                        <span className="text-brown-600 group-hover:text-gold-400 transition-colors text-sm shrink-0">+</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Summary / order form */}
          <div className="flex flex-col gap-5">

            {/* Branch */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brown-500 mb-2">Collect from</p>
              {branchesError && branches.length === 0 ? (
                <HomeDataNotice message="Locations unavailable." onRetry={() => { void refetchBranches(); }} />
              ) : branchesLoading ? (
                <div className="flex gap-2">
                  {[1,2,3].map(i => <Skeleton key={i} className="h-9 flex-1 bg-brown-800" />)}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {(branches as Branch[]).map((b) => (
                    <button
                      key={b.id}
                      onClick={() => {
                        if (items.length > 0 && branchId && branchId !== b.id) {
                          toast('Clear your box to change branch.', 'info');
                          return;
                        }
                        setBranch(b.id, b.name);
                      }}
                      className={`px-3 py-1.5 rounded-full text-xs font-sans font-medium border transition-colors ${
                        branchId === b.id
                          ? 'border-gold-400 bg-gold-400/10 text-gold-400'
                          : 'border-brown-700 text-brown-400 hover:border-brown-500 hover:text-cream-100'
                      }`}
                    >
                      {b.name.replace('Golden Crust – ', '')}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Time */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brown-500 mb-2">Ready at</p>
              <div className="flex gap-2 flex-wrap">
                {['07:00', '08:00', '09:00'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setPickupTime(t)}
                    className={`px-3 py-1.5 rounded-full text-xs font-mono border transition-colors ${
                      pickupTime === t
                        ? 'border-gold-400 bg-gold-400/10 text-gold-400'
                        : 'border-brown-700 text-brown-400 hover:border-brown-500 hover:text-cream-100'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Box summary */}
            <div className="border-t border-brown-800 pt-4">
              {items.length > 0 ? (
                <>
                  <ul className="flex flex-col gap-2 mb-4">
                    {items.map((item) => (
                      <li key={item.product.id} className="flex items-center gap-2 text-sm">
                        <span className="text-cream-200 truncate flex-1">{item.product.name}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button onClick={() => updateQty(item.product.id, item.quantity - 1)} className="text-brown-500 hover:text-cream-100 w-4 text-center">−</button>
                          <span className="tabular-nums w-3 text-center text-cream-100">{item.quantity}</span>
                          <button onClick={() => updateQty(item.product.id, item.quantity + 1)} className="text-brown-500 hover:text-cream-100 w-4 text-center">+</button>
                        </div>
                        <span className="text-brown-400 tabular-nums w-12 text-right">£{(item.product.price * item.quantity).toFixed(2)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex justify-between text-sm font-semibold mb-4">
                    <span className="text-brown-400">{cartCount} in the box</span>
                    <span className="text-cream-50 tabular-nums">£{total().toFixed(2)}</span>
                  </div>
                  <Link to="/order" className="block w-full text-center py-3 rounded-full bg-cream-50 text-brown-900 font-sans font-semibold text-sm hover:bg-cream-100 transition-colors">
                    Pre-order this box →
                  </Link>
                  <button onClick={clearCart} className="mt-2 w-full text-center text-xs text-brown-500 hover:text-brown-300 transition-colors">
                    Clear box
                  </button>
                </>
              ) : (
                <>
                  <p className="text-sm text-brown-500 mb-4 text-center">Nothing in here yet</p>
                  <Link to="/menu" className="block w-full text-center py-3 rounded-full border border-brown-700 text-brown-400 font-sans text-sm hover:border-brown-500 hover:text-cream-100 transition-colors">
                    Just browsing the menu
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
