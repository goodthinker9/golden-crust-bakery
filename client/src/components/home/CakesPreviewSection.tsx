import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCakes } from '@/hooks/useProducts';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import type { Product, CakeSize, CakeFlavour } from '@/types/api';

export default function CakesPreviewSection() {
  const {
    data: cakes = [],
    isLoading,
    isError,
    refetch,
  } = useCakes();
  const navigate = useNavigate();
  const [selectedCake, setSelectedCake] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState<CakeSize | null>(null);
  const [selectedFlavour, setSelectedFlavour] = useState<CakeFlavour | null>(null);
  const [message, setMessage] = useState('');
  const MAX_MSG = 30;

  // Set defaults when first cake loads
  const activeCake = selectedCake ?? cakes[0] ?? null;
  const options = activeCake?.cake_options;
  const activeSize = selectedSize ?? options?.sizes?.[0] ?? null;
  const activeFlavour = selectedFlavour ?? options?.flavours?.find((f) => f.available) ?? null;
  const totalPrice = (activeCake?.price ?? 0) + (activeSize?.price_addition ?? 0);

  function handleCakeSelect(cake: Product) {
    setSelectedCake(cake);
    setSelectedSize(cake.cake_options?.sizes?.[0] ?? null);
    setSelectedFlavour(cake.cake_options?.flavours?.find((f) => f.available) ?? null);
  }

  function handleOrder() {
    if (!activeCake) return;
    const params = new URLSearchParams({
      cake: activeCake.slug,
      size: activeSize?.label ?? '',
      flavour: activeFlavour?.label ?? '',
      message: message.slice(0, MAX_MSG),
    });
    navigate(`/order?${params.toString()}`);
  }

  return (
    <section className="py-20 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          eyebrow="10:00 — Cakes to order"
          title={<>Tell us the day.<br /><em>We bake the cake.</em></>}
          subtitle="Birthdays, weddings and Fridays. 48 hours' notice, collected from any branch."
          className="mb-12"
        />

        <div className="grid md:grid-cols-[1fr_380px] gap-10 items-start">
          {/* Cake picker */}
          <div>
            <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-4">Choose a cake</p>
            {isLoading ? (
              <div className="grid grid-cols-2 gap-4">
                {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="aspect-square rounded-2xl" />)}
              </div>
            ) : isError && cakes.length === 0 ? (
              <HomeDataNotice message="Cake options couldn't be loaded." onRetry={() => { void refetch(); }} />
            ) : cakes.length === 0 ? (
              <HomeDataNotice message="There are no cakes to show right now." />
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {(cakes as Product[]).map((cake) => (
                  <button
                    key={cake.id}
                    onClick={() => handleCakeSelect(cake)}
                    className={`relative rounded-2xl overflow-hidden aspect-square text-left transition-all ${
                      activeCake?.id === cake.id
                        ? 'ring-2 ring-accent ring-offset-2 ring-offset-background'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                    aria-pressed={activeCake?.id === cake.id}
                  >
                    <img
                      src={cake.image_url ?? 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=400&q=70'}
                      alt={cake.name}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-brown-900/80 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-3">
                      <p className="font-display text-cream-50 text-sm leading-tight">{cake.name.replace(' Celebration Cake', '').replace(' Layer Cake', '')}</p>
                      <p className="text-xs text-cream-200/70">From £{cake.price.toFixed(2)}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Builder */}
          <div className="bg-surface border border-border rounded-3xl p-6 flex flex-col gap-5 sticky top-24">
            {activeCake ? (
              <>
                <div>
                  <h3 className="font-display text-xl text-text-primary">{activeCake.name}</h3>
                  {activeCake.cake_options?.lead_time_hours && (
                    <p className="text-xs text-text-muted mt-1">
                      ⏱ {activeCake.cake_options.lead_time_hours}h notice required
                    </p>
                  )}
                </div>

                {/* Sizes */}
                {options?.sizes && options.sizes.length > 0 && (
                  <div>
                    <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-2">Size</p>
                    <div className="flex flex-wrap gap-2">
                      {options.sizes.map((s) => (
                        <button
                          key={s.label}
                          onClick={() => setSelectedSize(s)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-sans border transition-colors ${
                            activeSize?.label === s.label
                              ? 'bg-accent text-cream-50 border-accent'
                              : 'border-border text-text-secondary hover:border-accent'
                          }`}
                        >
                          {s.label} {s.price_addition > 0 && `+£${s.price_addition}`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Flavours */}
                {options?.flavours && options.flavours.length > 0 && (
                  <div>
                    <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-2">Flavour</p>
                    <div className="flex flex-wrap gap-2">
                      {options.flavours.map((f) => (
                        <button
                          key={f.label}
                          disabled={!f.available}
                          onClick={() => setSelectedFlavour(f)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-sans border transition-colors disabled:opacity-40 ${
                            activeFlavour?.label === f.label
                              ? 'bg-accent text-cream-50 border-accent'
                              : 'border-border text-text-secondary hover:border-accent'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Message */}
                <div>
                  <div className="flex justify-between mb-1">
                    <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted">Message on cake</p>
                    <span className={`text-xs tabular-nums ${message.length >= MAX_MSG ? 'text-red-500' : 'text-text-muted'}`}>
                      {message.length}/{MAX_MSG}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value.slice(0, MAX_MSG))}
                    placeholder="Happy Birthday Sarah!"
                    className="w-full h-10 px-3 rounded-xl border border-border bg-background text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>

                {/* Total + CTA */}
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <div>
                    <p className="text-xs text-text-muted">Total</p>
                    <p className="font-display text-3xl text-text-primary">£{totalPrice.toFixed(2)}</p>
                  </div>
                  <Button size="md" onClick={handleOrder} magnetic>Proceed to order →</Button>
                </div>
              </>
            ) : (
              <p className="text-sm leading-relaxed text-text-muted">
                {isLoading ? 'Cake options are loading.' : 'Choose an available cake to start your order.'}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
