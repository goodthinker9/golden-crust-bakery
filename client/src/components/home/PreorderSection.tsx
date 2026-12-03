import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useProducts } from '@/hooks/useProducts';
import { useBranches } from '@/hooks/useBranches';
import { useCart } from '@/store/cartStore';
import { useToast } from '@/components/ui/Toast';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import { staggerContainer, staggerItem } from '@/lib/animations';
import type { Product, Branch } from '@/types/api';

export default function PreorderSection() {
  const {
    data: products = [],
    isLoading: productsLoading,
    isError: productsError,
    refetch: refetchProducts,
  } = useProducts({ category: 'pastries' });
  const {
    data: branches = [],
    isLoading: branchesLoading,
    isError: branchesError,
    refetch: refetchBranches,
  } = useBranches();
  const { items, addItem, updateQty, total, branchId, setBranch, pickupTime, setPickupTime, clearCart } = useCart();
  const { toast } = useToast();

  const display = (products as Product[]).slice(0, 6);

  function handleAdd(product: Product) {
    const branch = (branches as Branch[]).find((b) => b.id === branchId) ?? (branches as Branch[])[0];
    if (!branch) {
      toast('Choose a bakery before adding items to your box.', 'error');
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
    if (!branchId) setBranch(branch.id, branch.name);
    toast(`${product.name} added`, 'success');
  }

  const cartCount = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <section className="bg-brown-900 text-cream-50 py-20 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          eyebrow="12:00 — Pre-order"
          title={<>Pack a box<br /><em>for the morning.</em></>}
          subtitle="Order before 8 pm, collect from 7 am. Pay in the branch when you arrive."
          className="mb-10"
        />

        <div className="grid md:grid-cols-[1fr_320px] gap-10">
          {/* Item picker */}
          <div>
            <p className="text-xs font-sans font-semibold uppercase tracking-widest text-brown-400 mb-4">
              Today's pastries
            </p>
            <motion.div
              className="grid grid-cols-2 sm:grid-cols-3 gap-3"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              {productsLoading
                ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-square rounded-2xl" />)
                : productsError && display.length === 0
                  ? <HomeDataNotice message="Pastries couldn't be loaded." onRetry={() => { void refetchProducts(); }} />
                  : display.length === 0
                    ? <HomeDataNotice message="There are no pastries available to pre-order right now." />
                    : display.map((product) => {
                    const inCart = items.find((i) => i.product.id === product.id);
                    return (
                      <motion.button
                        key={product.id}
                        variants={staggerItem}
                        onClick={() => handleAdd(product)}
                        className={`relative aspect-square rounded-2xl overflow-hidden text-left transition-all ${
                          inCart ? 'ring-2 ring-gold-400' : 'opacity-80 hover:opacity-100'
                        }`}
                        aria-label={`Add ${product.name}`}
                      >
                        <img
                          src={product.image_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=300&q=70'}
                          alt={product.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-brown-900/80 via-transparent to-transparent" />
                        <div className="absolute bottom-0 left-0 right-0 p-3">
                          <p className="font-display text-cream-50 text-xs leading-tight">{product.name}</p>
                          <p className="text-cream-200/70 text-xs">£{product.price.toFixed(2)}</p>
                        </div>
                        {inCart && (
                          <div className="absolute top-2 right-2 w-6 h-6 bg-gold-400 rounded-full flex items-center justify-center text-xs font-bold text-brown-900">
                            {inCart.quantity}
                          </div>
                        )}
                      </motion.button>
                    );
                    })}
            </motion.div>
          </div>

          {/* Summary card */}
          <div className="bg-brown-800 rounded-3xl p-6 flex flex-col gap-5">
            <h3 className="font-display text-xl text-cream-50">Your box</h3>

            {/* Branch */}
            <div>
              <p className="text-xs font-sans font-semibold uppercase tracking-widest text-brown-400 mb-2">Branch</p>
              {branchesError && branches.length === 0 ? (
                <HomeDataNotice message="Bakery locations couldn't be loaded." onRetry={() => { void refetchBranches(); }} />
              ) : branchesLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <>
                  <select
                    value={branchId}
                    onChange={(e) => {
                      const b = (branches as Branch[]).find((br) => br.id === e.target.value);
                      if (b) setBranch(b.id, b.name);
                    }}
                    disabled={items.length > 0}
                    className="w-full h-10 px-3 rounded-xl bg-brown-700 border border-brown-600 text-cream-100 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
                  >
                    <option value="">Choose a branch...</option>
                    {(branches as Branch[]).map((b) => (
                      <option key={b.id} value={b.id}>{b.name.replace('Golden Crust – ', '')}</option>
                    ))}
                  </select>
                  {items.length > 0 && (
                    <p className="mt-2 text-xs text-brown-400">
                      To change bakeries, empty your box first.
                      <button type="button" onClick={clearCart} className="ml-1 underline hover:text-cream-100">
                        Clear box
                      </button>
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Pickup time */}
            <div>
              <p className="text-xs font-sans font-semibold uppercase tracking-widest text-brown-400 mb-2">Pickup time</p>
              <input
                type="time"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
                min="07:00" max="18:00"
                className="w-full h-10 px-3 rounded-xl bg-brown-700 border border-brown-600 text-cream-100 text-sm focus:outline-none focus:ring-2 focus:ring-gold-400"
              />
            </div>

            {/* Items summary */}
            {items.length > 0 ? (
              <ul className="flex flex-col gap-2 text-sm">
                {items.map((item) => (
                  <li key={item.product.id} className="flex items-center justify-between gap-2">
                    <span className="text-cream-200 truncate">{item.product.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => updateQty(item.product.id, item.quantity - 1)} className="text-brown-400 hover:text-cream-100 w-5 text-center">−</button>
                      <span className="tabular-nums w-4 text-center text-cream-100">{item.quantity}</span>
                      <button onClick={() => updateQty(item.product.id, item.quantity + 1)} className="text-brown-400 hover:text-cream-100 w-5 text-center">+</button>
                      <span className="text-brown-400 w-14 text-right tabular-nums">£{(item.product.price * item.quantity).toFixed(2)}</span>
                    </div>
                  </li>
                ))}
                <li className="flex justify-between font-semibold text-cream-50 pt-2 border-t border-brown-700">
                  <span>Total</span>
                  <span className="tabular-nums">£{total().toFixed(2)}</span>
                </li>
              </ul>
            ) : (
              <p className="text-sm text-brown-400 text-center py-4">
                Tap items to add them to your box
              </p>
            )}

            <Link to="/order">
              <Button className="w-full" size="md" disabled={cartCount === 0}>
                Checkout ({cartCount} {cartCount === 1 ? 'item' : 'items'}) →
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
