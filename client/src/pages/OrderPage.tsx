import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { m, AnimatePresence } from 'framer-motion';
import { useBranches } from '@/hooks/useBranches';
import { useProducts, useCakes } from '@/hooks/useProducts';
import { useCreateOrder } from '@/hooks/useOrders';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/store/cartStore';
import { useToast } from '@/components/ui/Toast';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { Button } from '@/components/ui/Button';
import { cutoutForSlug } from '@/data/foodCutouts';
import { Skeleton } from '@/components/ui/Skeleton';
import { LazyImage } from '@/components/ui/LazyImage';
import { pageVariants } from '@/lib/animations';
import type { Branch, Product, CreateOrderPayload } from '@/types/api';

// ── Step labels ───────────────────────────────────────────────
const STEPS = ['Branch & time', 'Items', 'Your details', 'Confirm'];

// ── Helpers ───────────────────────────────────────────────────
function todayIso() {
  return new Date().toISOString().split('T')[0];
}

function slotTimes(opensAt: string, closesAt: string): string[] {
  const slots: string[] = [];
  const [oh, om] = opensAt.split(':').map(Number);
  const [ch, cm] = closesAt.split(':').map(Number);
  let mins = oh * 60 + om;
  const end = ch * 60 + cm;
  while (mins < end) {
    slots.push(`${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`);
    mins += 15;
  }
  return slots;
}

function toIso(date: string, time: string): string {
  return `${date}T${time}:00+00:00`;
}

function getCustomizationValue(
  item: CreateOrderPayload['items'][number] | undefined,
  key: string
): string {
  const value = item?.customisation?.[key];
  return typeof value === 'string' ? value : '';
}

function getSizeAddition(product: Product | undefined, item: CreateOrderPayload['items'][number]): number {
  const size = getCustomizationValue(item, 'size');
  return product?.cake_options?.sizes.find((option) => option.label === size)?.price_addition ?? 0;
}

// ── Progress bar ──────────────────────────────────────────────
function ProgressBar({ step, total }: { step: number; total: number }) {
  return (
    <div className="mb-10">
      <div className="flex justify-between mb-3">
        {STEPS.map((label, i) => (
          <div key={label} className={`flex flex-col items-center gap-1 ${i <= step ? 'opacity-100' : 'opacity-40'}`}>
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors ${
              i < step  ? 'bg-accent border-accent text-cream-50' :
              i === step ? 'border-accent text-accent' :
                           'border-border text-text-muted'
            }`}>
              {i < step ? '✓' : i + 1}
            </div>
            <span className="hidden sm:block text-xs font-sans text-text-muted">{label}</span>
          </div>
        ))}
      </div>
      <div className="relative h-1 bg-cream-200 dark:bg-brown-700 rounded-full overflow-hidden">
        <m.div
          className="absolute left-0 top-0 h-1 bg-accent rounded-full"
          animate={{ width: `${((step + 1) / total) * 100}%` }}
          transition={{ duration: 0.4 }}
        />
      </div>
    </div>
  );
}

// ── Step 1: Branch + pickup ───────────────────────────────────
function StepBranch({
  branches,
  orderType,
  setOrderType,
  selectedBranchId,
  setSelectedBranchId,
  pickupDate,
  setPickupDate,
  pickupTime,
  setPickupTime,
  onNext,
}: {
  branches: Branch[];
  orderType: 'preorder' | 'cake';
  setOrderType: (t: 'preorder' | 'cake') => void;
  selectedBranchId: string;
  setSelectedBranchId: (id: string) => void;
  pickupDate: string;
  setPickupDate: (d: string) => void;
  pickupTime: string;
  setPickupTime: (t: string) => void;
  onNext: () => void;
}) {
  const branch = branches.find((b) => b.id === selectedBranchId);
  const slots = branch ? slotTimes(branch.opens_at, branch.closes_at) : [];

  // For cakes, minimum 2 days ahead
  const minDate = orderType === 'cake'
    ? new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString().split('T')[0]
    : todayIso();

  return (
    <div className="flex flex-col gap-7">
      {/* Order type */}
      <div>
        <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-3">Order type</p>
        <div className="flex gap-3">
          {(['preorder', 'cake'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setOrderType(t)}
              className={`px-5 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                orderType === t ? 'bg-accent text-cream-50 border-accent' : 'border-border text-text-secondary hover:border-accent'
              }`}
            >
              {t === 'preorder' ? 'Pre-order pastries' : 'Celebration cake'}
            </button>
          ))}
        </div>
        {orderType === 'cake' && (
          <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
            ⏱ Celebration cakes require at least 48 hours' notice.
          </p>
        )}
      </div>

      {/* Branch */}
      <div>
        <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-3">Branch</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {branches.map((b) => (
            <button
              key={b.id}
              onClick={() => { setSelectedBranchId(b.id); setPickupTime(''); }}
              className={`p-4 rounded-2xl border text-left transition-all ${
                selectedBranchId === b.id ? 'border-accent bg-gold-300/10' : 'border-border hover:border-accent/60'
              }`}
            >
              <p className="font-sans font-medium text-text-primary text-sm">{b.name.replace('Golden Crust – ', '')}</p>
              <p className="text-xs text-text-muted mt-0.5">{b.opens_at}–{b.closes_at}</p>
              <p className="text-xs text-text-muted">{b.address.split(',')[0]}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Date */}
      {selectedBranchId && (
        <div>
          <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-3">Pickup date</p>
          <input
            type="date"
            value={pickupDate}
            min={minDate}
            onChange={(e) => { setPickupDate(e.target.value); setPickupTime(''); }}
            className="h-11 px-3 rounded-xl border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </div>
      )}

      {/* Time slots */}
      {pickupDate && branch && (
        <div>
          <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-3">Pickup time</p>
          <div className="flex flex-wrap gap-2">
            {slots.map((slot) => (
              <button
                key={slot}
                onClick={() => setPickupTime(slot)}
                className={`px-3 py-1.5 rounded-xl border text-sm font-mono transition-colors ${
                  pickupTime === slot ? 'bg-accent text-cream-50 border-accent' : 'border-border text-text-secondary hover:border-accent'
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>
      )}

      <Button
        disabled={!selectedBranchId || !pickupDate || !pickupTime}
        onClick={onNext}
        size="lg"
        className="mt-2 self-start"
      >
        Continue to items →
      </Button>
    </div>
  );
}

// ── Step 2: Items ─────────────────────────────────────────────
function StepItems({
  orderType,
  items,
  setItems,
  onNext,
  onBack,
}: {
  orderType: 'preorder' | 'cake';
  items: CreateOrderPayload['items'];
  setItems: (items: CreateOrderPayload['items']) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const { data: products = [], isLoading: loadingProducts } = useProducts({
    category: orderType === 'cake' ? 'cakes' : 'pastries',
  });
  const { data: cakes = [], isLoading: loadingCakes } = useCakes();
  const displayProducts = (orderType === 'cake' ? cakes : products) as Product[];
  const isLoading = orderType === 'cake' ? loadingCakes : loadingProducts;

  function toggleItem(product: Product) {
    const existing = items.find((i) => i.product_id === product.id);
    if (existing) {
      setItems(items.filter((i) => i.product_id !== product.id));
      return;
    }

    const newItem: CreateOrderPayload['items'][number] = { product_id: product.id, quantity: 1 };
    if (orderType === 'cake') {
      const defaultSize = product.cake_options?.sizes[0]?.label;
      const defaultFlavour = product.cake_options?.flavours.find((flavour) => flavour.available)?.label;
      const customisation: Record<string, unknown> = {};
      if (defaultSize) customisation.size = defaultSize;
      if (defaultFlavour) customisation.flavour = defaultFlavour;
      newItem.customisation = customisation;
    }
    setItems([...items, newItem]);
  }

  function setQty(productId: string, qty: number) {
    if (qty <= 0) {
      setItems(items.filter((i) => i.product_id !== productId));
    } else {
      setItems(items.map((i) => i.product_id === productId ? { ...i, quantity: qty } : i));
    }
  }

  function updateCustomisation(productId: string, field: string, value: string) {
    setItems(items.map((item) => item.product_id === productId
      ? { ...item, customisation: { ...item.customisation, [field]: value } }
      : item
    ));
  }

  return (
    <div className="flex flex-col gap-6">
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="aspect-square rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {displayProducts.map((product) => {
            const inOrder = items.find((i) => i.product_id === product.id);
            return (
              <div
                key={product.id}
                className={`relative rounded-2xl border overflow-hidden cursor-pointer transition-all ${
                  inOrder ? 'ring-2 ring-accent ring-offset-2 ring-offset-background border-accent' : 'border-border hover:border-accent/60'
                }`}
              >
                <button
                  type="button"
                  className="block w-full text-left"
                  onClick={() => toggleItem(product)}
                  aria-pressed={Boolean(inOrder)}
                  aria-label={`${inOrder ? 'Remove' : 'Select'} ${product.name}`}
                >
                  <LazyImage
                    src={product.image_url ?? '/images/bake/cookie.webp'}
                    alt={product.name}
                    width={400}
                    height={300}
                    className="w-full aspect-[4/3]"
                  />
                  <div className="p-3">
                    <p className="font-sans font-medium text-text-primary text-sm leading-tight">{product.name}</p>
                    <p className="text-xs text-text-muted mt-0.5">£{product.price.toFixed(2)}</p>
                  </div>
                </button>
                {orderType === 'cake' && inOrder && product.cake_options && (
                  <div className="flex flex-col gap-2 px-3 pb-3" onClick={(event) => event.stopPropagation()}>
                    {product.cake_options.sizes.length > 0 && (
                      <label className="flex flex-col gap-1 text-xs text-text-muted">
                        Size
                        <select
                          value={getCustomizationValue(inOrder, 'size') || product.cake_options.sizes[0].label}
                          onChange={(event) => updateCustomisation(product.id, 'size', event.target.value)}
                          className="h-9 rounded-lg border border-border bg-background px-2 text-xs text-text-primary"
                        >
                          {product.cake_options.sizes.map((size) => (
                            <option key={size.label} value={size.label}>
                              {size.label}{size.price_addition > 0 ? ` (+£${size.price_addition.toFixed(2)})` : ''}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {product.cake_options.flavours.some((flavour) => flavour.available) && (
                      <label className="flex flex-col gap-1 text-xs text-text-muted">
                        Flavour
                        <select
                          value={getCustomizationValue(inOrder, 'flavour') || product.cake_options.flavours.find((flavour) => flavour.available)?.label}
                          onChange={(event) => updateCustomisation(product.id, 'flavour', event.target.value)}
                          className="h-9 rounded-lg border border-border bg-background px-2 text-xs text-text-primary"
                        >
                          {product.cake_options.flavours.filter((flavour) => flavour.available).map((flavour) => (
                            <option key={flavour.label} value={flavour.label}>{flavour.label}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label className="flex flex-col gap-1 text-xs text-text-muted">
                      Message on cake
                      <input
                        type="text"
                        maxLength={30}
                        value={getCustomizationValue(inOrder, 'message')}
                        onChange={(event) => updateCustomisation(product.id, 'message', event.target.value)}
                        onClick={(event) => event.stopPropagation()}
                        className="h-9 rounded-lg border border-border bg-background px-2 text-xs text-text-primary"
                      />
                    </label>
                  </div>
                )}
                {inOrder && (
                  <div
                    className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-background/95 p-1 shadow-sm"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => setQty(product.id, inOrder.quantity - 1)}
                      className="w-6 h-6 rounded-full bg-background border border-border text-sm flex items-center justify-center"
                      aria-label={`Decrease ${product.name} quantity`}
                    >
                      −
                    </button>
                    <span className="tabular-nums text-sm font-medium w-5 text-center">{inOrder.quantity}</span>
                    <button
                      onClick={() => setQty(product.id, inOrder.quantity + 1)}
                      className="w-6 h-6 rounded-full bg-background border border-border text-sm flex items-center justify-center"
                      aria-label={`Increase ${product.name} quantity`}
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {items.length === 0 && (
        <p className="text-sm text-text-muted">Select at least one item to continue.</p>
      )}

      <div className="flex gap-3 mt-2">
        <Button variant="outline" onClick={onBack}>← Back</Button>
        <Button onClick={onNext} disabled={items.length === 0}>Continue →</Button>
      </div>
    </div>
  );
}

// ── Step 3: Details ───────────────────────────────────────────
function StepDetails({
  profile,
  notes,
  setNotes,
  onNext,
  onBack,
}: {
  profile: { full_name: string | null; phone: string | null } | null;
  notes: string;
  setNotes: (n: string) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  return (
    <div className="flex flex-col gap-6 max-w-md">
      <div className="bg-surface border border-border rounded-2xl p-5">
        <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-3">Your details</p>
        <p className="font-medium text-text-primary">{profile?.full_name ?? '—'}</p>
        <p className="text-sm text-text-muted">{profile?.phone ?? 'No phone on file'}</p>
        <p className="text-xs text-text-muted mt-2">
          Update your name or phone on the{' '}
          <a href="/account" className="text-accent hover:underline">account page</a>.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="order-notes" className="text-sm font-medium text-text-secondary">
          Order notes (optional)
        </label>
        <textarea
          id="order-notes"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={500}
          placeholder="Any special instructions, allergies we should know about..."
          className="px-3 py-2.5 rounded-xl border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent resize-none"
        />
      </div>

      <div className="flex gap-3 mt-2">
        <Button variant="outline" onClick={onBack}>← Back</Button>
        <Button onClick={onNext}>Review order →</Button>
      </div>
    </div>
  );
}

// ── Step 4: Review + confirm ──────────────────────────────────
function StepReview({
  branch,
  pickupDate,
  pickupTime,
  orderType,
  items,
  notes,
  products,
  onConfirm,
  onBack,
  isSubmitting,
}: {
  branch: Branch | undefined;
  pickupDate: string;
  pickupTime: string;
  orderType: 'preorder' | 'cake';
  items: CreateOrderPayload['items'];
  notes: string;
  products: Product[];
  onConfirm: () => void;
  onBack: () => void;
  isSubmitting: boolean;
}) {
  const productMap = new Map(products.map((p) => [p.id, p]));
  const total = items.reduce((s, item) => {
    const p = productMap.get(item.product_id);
    return s + ((p?.price ?? 0) + getSizeAddition(p, item)) * item.quantity;
  }, 0);

  return (
    <div className="flex flex-col gap-6 max-w-md">
      {/* Summary */}
      <div className="bg-surface border border-border rounded-2xl p-5 flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <span className="text-text-muted">Branch</span>
          <span className="font-medium text-text-primary">{branch?.name.replace('Golden Crust – ', '') ?? '—'}</span>
          <span className="text-text-muted">Pickup</span>
          <span className="font-medium text-text-primary tabular-nums">{pickupDate} at {pickupTime}</span>
          <span className="text-text-muted">Type</span>
          <span className="font-medium text-text-primary capitalize">{orderType}</span>
        </div>

        <hr className="border-border" />

        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            const product = productMap.get(item.product_id);
            const size = getCustomizationValue(item, 'size');
            const flavour = getCustomizationValue(item, 'flavour');
            const message = getCustomizationValue(item, 'message');
            const unitPrice = (product?.price ?? 0) + getSizeAddition(product, item);
            return (
              <li key={item.product_id} className="flex justify-between text-sm">
                <span className="text-text-secondary">
                  {product?.name ?? item.product_id} × {item.quantity}
                  {(size || flavour || message) && (
                    <span className="block text-xs text-text-muted">
                      {[size, flavour, message && `“${message}”`].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </span>
                <span className="tabular-nums font-medium">£{(unitPrice * item.quantity).toFixed(2)}</span>
              </li>
            );
          })}
        </ul>

        <div className="flex justify-between font-semibold">
          <span>Total</span>
          <span className="tabular-nums">£{total.toFixed(2)}</span>
        </div>
      </div>

      {/* Payment method */}
      <div className="bg-gold-300/10 border border-gold-300/40 rounded-2xl p-4">
        <p className="text-sm font-sans font-semibold text-brown-700 dark:text-gold-300 mb-1">💳 Pay at pickup</p>
        <p className="text-xs text-text-muted">
          Payment is collected in store when you collect your order.
          We accept card and cash.
          {/* PaymentMethod component — ready for Stripe/Chapa integration in a future phase */}
        </p>
      </div>

      {notes && (
        <div className="text-sm text-text-secondary bg-cream-100 dark:bg-brown-800 rounded-xl p-3">
          <span className="font-medium">Notes: </span>{notes}
        </div>
      )}

      <div className="flex gap-3 mt-2">
        <Button variant="outline" onClick={onBack} disabled={isSubmitting}>← Back</Button>
        <Button onClick={onConfirm} loading={isSubmitting} magnetic>Place order</Button>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────
export default function OrderPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, profile, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const { data: branches = [], isLoading: loadingBranches } = useBranches();
  const { data: allProducts = [] } = useProducts();
  const { data: cakeProducts = [], isLoading: loadingCakeProducts } = useCakes();
  const cart = useCart();
  const createOrder = useCreateOrder();

  const [step, setStep] = useState(0);
  const [orderType, setOrderType] = useState<'preorder' | 'cake'>(
    searchParams.get('cake') ? 'cake' : 'preorder'
  );
  const [selectedBranchId, setSelectedBranchId] = useState(cart.branchId ?? '');
  const [pickupDate, setPickupDate] = useState(cart.pickupDate ?? todayIso());
  const [pickupTime, setPickupTime] = useState(cart.pickupTime ?? '');
  const [orderItems, setOrderItems] = useState<CreateOrderPayload['items']>(
    cart.items.map((i) => ({ product_id: i.product.id, quantity: i.quantity }))
  );
  const [notes, setNotes] = useState('');
  const [prefilledCakeSlug, setPrefilledCakeSlug] = useState('');
  const requestedCakeSlug = searchParams.get('cake');
  const returnTo = `${location.pathname}${location.search}`;

  useEffect(() => {
    if (
      loadingCakeProducts ||
      !requestedCakeSlug ||
      requestedCakeSlug === 'custom' ||
      prefilledCakeSlug === requestedCakeSlug
    ) return;

    setPrefilledCakeSlug(requestedCakeSlug);
    const cake = cakeProducts.find((product) => product.slug === requestedCakeSlug);
    if (!cake) {
      toast('That cake is no longer available. Please choose another cake.', 'error');
      return;
    }

    const customisation: Record<string, unknown> = {};
    const size = searchParams.get('size');
    const flavour = searchParams.get('flavour');
    const message = searchParams.get('message');
    if (size) customisation.size = size;
    if (flavour) customisation.flavour = flavour;
    if (message) customisation.message = message.slice(0, 30);

    setOrderType('cake');
    setOrderItems([{ product_id: cake.id, quantity: 1, customisation }]);
  }, [cakeProducts, loadingCakeProducts, prefilledCakeSlug, requestedCakeSlug, searchParams, toast]);

  // Redirect to login if not authenticated (preserve state via URL)
  useEffect(() => {
    if (!authLoading && !user && step >= 2) {
      navigate('/login', { state: { from: returnTo } });
    }
  }, [authLoading, user, step, navigate, returnTo]);

  if (loadingBranches) {
    return (
      <PageTransition>
        <div className="max-w-3xl mx-auto px-4 py-16">
          <Skeleton className="h-10 w-48 mb-8" />
          <Skeleton className="h-64 w-full rounded-3xl" />
        </div>
      </PageTransition>
    );
  }

  async function handleConfirm() {
    if (!user) { navigate('/login', { state: { from: returnTo } }); return; }

    try {
      const orderId = await createOrder.mutateAsync({
        branch_id:   selectedBranchId,
        type:        orderType,
        pickup_time: toIso(pickupDate, pickupTime),
        notes:       notes || undefined,
        items:       orderItems,
      });
      cart.clearCart();
      navigate(`/order/confirmation/${orderId}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Order failed. Please try again.', 'error');
    }
  }

  const allProductsArr = [...(allProducts as Product[]), ...(cakeProducts as Product[])];

  // ── Bag panel ────────────────────────────────────────────────
  const bagItems = cart.items;
  const inBag = new Set(bagItems.map((item) => item.product.id));
  const suggestions = (allProducts as Product[])
    .filter((product) => product.is_active !== false && !inBag.has(product.id))
    .slice(0, 6);

  function handleQuickAdd(product: Product) {
    const branch =
      (branches as Branch[]).find((b) => b.id === selectedBranchId) ?? (branches as Branch[])[0];
    if (!branch) {
      toast('No bakery is available for this order right now.', 'error');
      return;
    }
    const result = cart.addItem(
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
        `Your bag is set to ${result.existingBranch}. Remove its items before choosing another bakery.`,
        'error'
      );
      return;
    }
    if (!selectedBranchId) setSelectedBranchId(branch.id);
    setOrderItems((prev) =>
      prev.some((item) => item.product_id === product.id)
        ? prev.map((item) =>
            item.product_id === product.id ? { ...item, quantity: item.quantity + 1 } : item
          )
        : [...prev, { product_id: product.id, quantity: 1 }]
    );
    toast(`${product.name} added to your bag`, 'success');
  }

  return (
    <PageTransition>
      <SEO title="Place an order" description="Pre-order pastries or book a celebration cake from Golden Crust Bakery." />

      <div className="order-page">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <header className="order-page__heading">
            <div>
              <p className="order-page__pill">Pre-order</p>
              <h1 className="order-page__title">
                Your <em>order.</em>
              </h1>
            </div>
            <p className="order-page__intro">
              Order before 8 pm and your bag is ready from 7 am. You pay in the shop
              when you collect.
            </p>
          </header>

          <div className="order-page__layout">
            {/* ── In the bag ─────────────────────────────── */}
            <aside className="order-bag" aria-label="Your bag">
              <div className="order-bag__top">
                <span>
                  <i aria-hidden>●</i> In the bag
                </span>
                <span>Golden Crust</span>
              </div>

              {bagItems.length === 0 ? (
                <div className="order-bag__empty">
                  <h2>Nothing in the bag yet.</h2>
                  <Link to="/menu" className="order-bag__cta">
                    See the menu <span aria-hidden>→</span>
                  </Link>
                </div>
              ) : (
                <ul className="order-bag__list">
                  {bagItems.map((item, index) => (
                    <li key={item.product.id}>
                      <img
                        src={cutoutForSlug(item.product.slug, index)}
                        alt=""
                        width={56}
                        height={56}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="order-bag__item">
                        <strong>{item.product.name}</strong>
                        <small>
                          {item.quantity} × £{item.product.price.toFixed(2)}
                        </small>
                      </span>
                      <span className="order-bag__qty">
                        <button
                          type="button"
                          onClick={() => cart.updateQty(item.product.id, item.quantity - 1)}
                          aria-label={`Remove one ${item.product.name}`}
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => cart.updateQty(item.product.id, item.quantity + 1)}
                          aria-label={`Add one ${item.product.name}`}
                        >
                          +
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="order-bag__suggest">
                <p className="order-bag__label">Add from today&rsquo;s bake</p>
                <div className="order-bag__chips">
                  {suggestions.map((product, index) => (
                    <button
                      key={product.id}
                      type="button"
                      className="order-bag__chip"
                      onClick={() => handleQuickAdd(product)}
                      aria-label={`Add ${product.name} to your bag`}
                    >
                      <img
                        src={cutoutForSlug(product.slug, index)}
                        alt=""
                        width={40}
                        height={40}
                        loading="lazy"
                        decoding="async"
                      />
                      <span>{product.name}</span>
                      <b aria-hidden>+</b>
                    </button>
                  ))}
                </div>
              </div>

              <div className="order-bag__total">
                <span>Total</span>
                <strong>£{cart.total().toFixed(2)}</strong>
              </div>
            </aside>

            {/* ── The form ───────────────────────────────── */}
            <div className="order-form">
              <ProgressBar step={step} total={STEPS.length} />

              <AnimatePresence mode="wait">
                <m.div
                  key={step}
                  variants={pageVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  {step === 0 && (
                    <StepBranch
                      branches={branches as Branch[]}
                      orderType={orderType}
                      setOrderType={setOrderType}
                      selectedBranchId={selectedBranchId}
                      setSelectedBranchId={setSelectedBranchId}
                      pickupDate={pickupDate}
                      setPickupDate={setPickupDate}
                      pickupTime={pickupTime}
                      setPickupTime={setPickupTime}
                      onNext={() => setStep(1)}
                    />
                  )}
                  {step === 1 && (
                    <StepItems
                      orderType={orderType}
                      items={orderItems}
                      setItems={setOrderItems}
                      onNext={() => {
                        if (!user) { navigate('/login', { state: { from: returnTo } }); return; }
                        setStep(2);
                      }}
                      onBack={() => setStep(0)}
                    />
                  )}
                  {step === 2 && (
                    <StepDetails
                      profile={profile}
                      notes={notes}
                      setNotes={setNotes}
                      onNext={() => setStep(3)}
                      onBack={() => setStep(1)}
                    />
                  )}
                  {step === 3 && (
                    <StepReview
                      branch={(branches as Branch[]).find((b) => b.id === selectedBranchId)}
                      pickupDate={pickupDate}
                      pickupTime={pickupTime}
                      orderType={orderType}
                      items={orderItems}
                      notes={notes}
                      products={allProductsArr}
                      onConfirm={handleConfirm}
                      onBack={() => setStep(2)}
                      isSubmitting={createOrder.isPending}
                    />
                  )}
                </m.div>
              </AnimatePresence>

              <p className="order-form__note">
                <span aria-hidden>●</span> You pay in the shop when you collect.
              </p>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
