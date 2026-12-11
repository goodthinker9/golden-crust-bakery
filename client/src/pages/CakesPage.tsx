import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCakes } from '@/hooks/useProducts';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { getLenis } from '@/lib/lenis';
import { CakesHero } from '@/components/cakes/CakesHero';
import { CakeBuilderSection } from '@/components/cakes/CakeBuilderSection';
import { CakeGallery } from '@/components/cakes/CakeGallery';
import { CakeFaq } from '@/components/cakes/CakeFaq';
import { DEMO_CAKES, shortCakeName } from '@/components/cakes/cakeData';
import type { Product, CakeSize, CakeFlavour } from '@/types/api';

const MAX_MESSAGE = 30;

function scrollTo(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  const y = target.getBoundingClientRect().top + window.scrollY - 70;
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(y, { duration: 1.1 });
  else window.scrollTo({ top: y, behavior: 'smooth' });
}

export default function CakesPage() {
  const { data: apiCakes = [] } = useCakes();
  const navigate = useNavigate();

  const cakes = useMemo<Product[]>(
    () => (apiCakes.length > 0 ? apiCakes : DEMO_CAKES),
    [apiCakes]
  );

  const [cakeId, setCakeId] = useState<string | null>(null);
  const [sizeLabel, setSizeLabel] = useState<string | null>(null);
  const [flavourLabel, setFlavourLabel] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  const activeCake = cakes.find((c) => c.id === cakeId) ?? cakes[0] ?? null;
  const options = activeCake?.cake_options;
  const activeSize: CakeSize | null =
    options?.sizes.find((s) => s.label === sizeLabel) ?? options?.sizes[0] ?? null;
  const activeFlavour: CakeFlavour | null =
    options?.flavours.find((f) => f.label === flavourLabel) ??
    options?.flavours.find((f) => f.available) ??
    null;
  const total = (activeCake?.price ?? 0) + (activeSize?.price_addition ?? 0);
  const noticeHours = options?.lead_time_hours ?? 48;

  function selectCake(cake: Product) {
    setCakeId(cake.id);
    setSizeLabel(cake.cake_options?.sizes[0]?.label ?? null);
    setFlavourLabel(cake.cake_options?.flavours.find((f) => f.available)?.label ?? null);
  }

  function orderFromGallery(cake: Product) {
    selectCake(cake);
    scrollTo('build');
  }

  function handleOrder() {
    if (!activeCake) return;
    const params = new URLSearchParams({
      cake: activeCake.slug,
      size: activeSize?.label ?? '',
      flavour: activeFlavour?.label ?? '',
      message: message.slice(0, MAX_MESSAGE),
    });
    navigate(`/order?${params.toString()}`);
  }

  return (
    <PageTransition>
      <SEO
        title="Celebration cakes"
        description="Tell us the day — we bake the cake. Celebration cakes made to order with 48 hours' notice and collected from any Golden Crust branch."
        path="/cakes"
        image="/images/cakes/cake-strawberry-layer.webp"
      />

      <div className="cakes-page">
        <CakesHero
          onOrder={() => scrollTo('build')}
          onBrowse={() => scrollTo('gallery')}
        />

        <CakeBuilderSection
          cakes={cakes}
          activeCake={activeCake}
          activeSize={activeSize}
          activeFlavour={activeFlavour}
          message={message}
          total={total}
          noticeHours={noticeHours}
          onSelectCake={selectCake}
          onSelectSize={(size) => setSizeLabel(size.label)}
          onSelectFlavour={(flavour) => setFlavourLabel(flavour.label)}
          onMessageChange={setMessage}
          onOrder={handleOrder}
        />

        <CakeGallery cakes={cakes} activeId={activeCake?.id} onOrder={orderFromGallery} />

        <CakeFaq />

        {activeCake && (
          <p className="sr-only" aria-live="polite">
            {shortCakeName(activeCake.name)} selected. Your cake: £{total.toFixed(2)}.
          </p>
        )}
      </div>
    </PageTransition>
  );
}
