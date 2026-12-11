import { useMemo } from 'react';
import { useCoffee } from '@/hooks/useProducts';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { getLenis } from '@/lib/lenis';
import { CoffeeHero } from '@/components/coffee/CoffeeHero';
import { CoffeeBar } from '@/components/coffee/CoffeeBar';
import { BeansSection } from '@/components/coffee/BeansSection';
import { DEMO_DRINKS } from '@/components/coffee/coffeeData';
import type { Product } from '@/types/api';

function scrollToBeans() {
  const target = document.getElementById('beans');
  if (!target) return;
  const y = target.getBoundingClientRect().top + window.scrollY - 70;
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(y, { duration: 1.1 });
  else window.scrollTo({ top: y, behavior: 'smooth' });
}

export default function CoffeePage() {
  const { data: apiCoffees = [], isLoading } = useCoffee();

  const coffees = useMemo<Product[]>(
    () => (apiCoffees.length > 0 ? apiCoffees : DEMO_DRINKS),
    [apiCoffees]
  );

  return (
    <PageTransition>
      <SEO
        title="Coffee"
        description="Roasted on Tuesdays, poured all week. Four small-batch coffees at the bar, and the same beans bagged to take home."
        path="/coffee"
        image="/images/coffee/pour-over.webp"
      />

      <div className="coffee-page">
        <CoffeeHero onOrderBeans={scrollToBeans} />
        <CoffeeBar coffees={coffees} isLoading={isLoading} onBuyBeans={scrollToBeans} />
        <BeansSection />
      </div>
    </PageTransition>
  );
}
