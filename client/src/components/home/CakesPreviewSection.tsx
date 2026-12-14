import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'framer-motion';
import { useCakes } from '@/hooks/useProducts';
import { Skeleton } from '@/components/ui/Skeleton';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import { cakeCutout } from '@/components/cakes/cakeData';
import type { Product, CakeSize, CakeFlavour } from '@/types/api';

export default function CakesPreviewSection() {
  const { data: cakes = [], isLoading, isError, refetch } = useCakes();
  const navigate = useNavigate();
  const [selectedCake, setSelectedCake] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState<CakeSize | null>(null);
  const [selectedFlavour, setSelectedFlavour] = useState<CakeFlavour | null>(null);
  const [message, setMessage] = useState('');
  const MAX_MSG = 30;

  const activeCake = selectedCake ?? (cakes as Product[])[0] ?? null;
  const options = activeCake?.cake_options;
  const activeSize = selectedSize ?? options?.sizes?.[0] ?? null;
  const activeFlavour = selectedFlavour ?? options?.flavours?.find((f) => f.available) ?? null;
  const totalPrice = (activeCake?.price ?? 0) + (activeSize?.price_addition ?? 0);

  // A cut-out with no background, so the cake floats on the cream page.
  // Live cake photos have a background, so they are never shown here.
  const activeIndex = Math.max(0, (cakes as Product[]).findIndex((c) => c.id === activeCake?.id));
  const cakeImage = activeCake ? cakeCutout(activeCake.slug, activeIndex) : '';

  function handleCakeSelect(cake: Product) {
    setSelectedCake(cake);
    setSelectedSize(cake.cake_options?.sizes?.[0] ?? null);
    setSelectedFlavour(cake.cake_options?.flavours?.find((f) => f.available) ?? null);
  }

  function handleOrder() {
    if (!activeCake) return;
    navigate(`/order?${new URLSearchParams({
      cake: activeCake.slug,
      size: activeSize?.label ?? '',
      flavour: activeFlavour?.label ?? '',
      message: message.slice(0, MAX_MSG),
    }).toString()}`);
  }

  return (
    <section className="py-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">

        <p className="section-eyebrow mb-2">10:00 — Cakes to order</p>

        <div className="cake-preview-grid">
          {/* Left: list + headline */}
          <div>
            <h2 className="section-title mb-10">
              Tell us the day.<br /><em>We bake the cake.</em>
            </h2>

            {/* Cake list — numbered text rows like Fika */}
            {isLoading ? (
              <div className="flex flex-col divide-y divide-border">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="py-5 flex gap-4"><Skeleton className="h-5 w-48" /><Skeleton className="h-5 w-20 ml-auto" /></div>
                ))}
              </div>
            ) : isError && cakes.length === 0 ? (
              <HomeDataNotice message="Cakes couldn't be loaded." onRetry={() => { void refetch(); }} />
            ) : cakes.length === 0 ? (
              <HomeDataNotice message="No cakes available right now." />
            ) : (
              <div className="flex flex-col divide-y divide-border/60">
                {(cakes as Product[]).map((cake, i) => (
                  <button
                    key={cake.id}
                    onClick={() => handleCakeSelect(cake)}
                    aria-pressed={activeCake?.id === cake.id}
                    className={`group flex items-baseline gap-3 py-5 text-left w-full transition-colors ${
                      activeCake?.id === cake.id ? 'text-accent-ink' : 'hover:text-accent-ink'
                    }`}
                  >
                    <span className="font-sans text-xs tabular-nums text-text-muted w-5 shrink-0">
                      0{i + 1}
                    </span>
                    <span className="font-display text-xl text-current">
                      {cake.name.replace(' Celebration Cake', '').replace(' Layer Cake', '')}
                    </span>
                    <span className="ml-auto font-sans text-sm text-text-muted tabular-nums shrink-0">
                      from £{cake.price.toFixed(2)}
                    </span>
                    {cake.cake_options && (
                      <span className="text-xs text-text-muted shrink-0 hidden sm:block">
                        serves {cake.cake_options.sizes[0] ? cake.cake_options.sizes[0].label.replace('"', '"') : ''}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="cake-preview-photo">
            <AnimatePresence mode="wait">
              {cakeImage ? (
                <m.img
                  key={cakeImage}
                  src={cakeImage}
                  alt={activeCake?.name ?? 'Cake'}
                  width={720}
                  height={900}
                  loading="lazy"
                  decoding="async"
                  initial={{ opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.35 }}
                />
              ) : (
                <div key="no-cake-photo" className="cake-preview-photo__empty" role="status">
                  {activeCake ? 'Cake photograph unavailable' : 'Choose a cake to preview'}
                </div>
              )}
            </AnimatePresence>
            {activeCake && <span className="cake-preview-photo__caption">Made to order · from £{activeCake.price.toFixed(2)}</span>}
          </div>

          {/* Right: order builder — minimal Fika-style */}
          <div className="md:w-72 lg:w-80 shrink-0">
            <div className="cake-builder">
              <h3 className="cake-builder__title">Build your order</h3>

              {activeCake ? (
                <>
                  <p className="cake-builder__name">{activeCake.name.replace(' Celebration Cake', '').replace(' Layer Cake', '')}</p>
                  {activeCake.description && (
                    <p className="cake-builder__desc">{activeCake.description.split('.')[0]}.</p>
                  )}

                  {/* Size */}
                  {options?.sizes && options.sizes.length > 0 && (
                    <div className="cake-builder__field">
                      <span className="cake-builder__label">Size</span>
                      <div className="cake-builder__chips">
                        {options.sizes.map((s) => (
                          <button
                            key={s.label}
                            onClick={() => setSelectedSize(s)}
                            aria-pressed={activeSize?.label === s.label}
                            className={`cake-chip ${activeSize?.label === s.label ? 'cake-chip--active' : ''}`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Flavour */}
                  {options?.flavours && options.flavours.length > 0 && (
                    <div className="cake-builder__field">
                      <span className="cake-builder__label">Flavour</span>
                      <div className="cake-builder__chips">
                        {options.flavours.map((f) => (
                          <button
                            key={f.label}
                            disabled={!f.available}
                            onClick={() => setSelectedFlavour(f)}
                            aria-pressed={activeFlavour?.label === f.label}
                            className={`cake-chip ${activeFlavour?.label === f.label ? 'cake-chip--active' : ''} disabled:opacity-30`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Message */}
                  <div className="cake-builder__field">
                    <div className="flex justify-between">
                      <span className="cake-builder__label">Message on the cake</span>
                      <span className={`text-xs tabular-nums ${message.length >= MAX_MSG ? 'text-red-500' : 'text-text-muted'}`}>
                        {MAX_MSG - message.length} letters left
                      </span>
                    </div>
                    <input
                      type="text"
                      value={message}
                      onChange={(e) => setMessage(e.target.value.slice(0, MAX_MSG))}
                      placeholder="Happy Birthday"
                      maxLength={MAX_MSG}
                      className="cake-builder__input"
                    />
                  </div>

                  {/* Total */}
                  <div className="cake-builder__footer">
                    <div>
                      <p className="text-xs text-text-muted">Your cake</p>
                      <p className="font-display text-3xl text-text-primary tabular-nums">£{totalPrice.toFixed(2)}</p>
                      <p className="text-2xs text-text-muted mt-0.5">Order {options?.lead_time_hours ?? 48} hours ahead · Paid when you collect</p>
                    </div>
                    <button onClick={handleOrder} className="cake-builder__cta">
                      Order this cake →
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-sm text-text-muted mt-4">Select a cake on the left to start your order.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
