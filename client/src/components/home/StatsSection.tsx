import { m } from 'framer-motion';
import { Link } from 'react-router-dom';
import { CounterUp } from '@/components/ui/CounterUp';
import { staggerContainer, staggerItem } from '@/lib/animations';
import { useBranches } from '@/hooks/useBranches';
import { useCakes, useCoffee, useProducts } from '@/hooks/useProducts';

export default function StatsSection() {
  const { data: products = [], isLoading: productsLoading, isError: productsError } = useProducts();
  const { data: cakes = [], isLoading: cakesLoading, isError: cakesError } = useCakes();
  const { data: coffees = [], isLoading: coffeeLoading, isError: coffeeError } = useCoffee();
  const { data: branches = [], isLoading: branchesLoading, isError: branchesError } = useBranches();
  const stats = [
    {
      value: products.length,
      loading: productsLoading,
      error: productsError,
      label: 'bakes on the menu',
      image: '/images/bake/croissant.webp',
      link: '/menu',
    },
    {
      value: cakes.length,
      loading: cakesLoading,
      error: cakesError,
      label: 'cakes to order',
      image: '/images/cakes/cake-strawberry-layer.webp',
      link: '/cakes',
    },
    {
      value: coffees.length,
      loading: coffeeLoading,
      error: coffeeError,
      label: 'coffee choices',
      image: '/images/coffee/bag-counter-espresso.webp',
      link: '/coffee',
    },
    {
      value: branches.length,
      loading: branchesLoading,
      error: branchesError,
      label: 'London bakeries',
      image: '/images/bake/sourdough.webp',
      link: '/locations',
    },
  ];

  return (
    <section className="stats-section">
      <div className="stats-section__inner">
        <m.div
          className="stats-section__header"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <div>
            <p className="section-eyebrow mb-3">
            11:00 — By the numbers
            </p>
            <h2 className="stats-section__title">
              Counted every<br />morning.
            </h2>
          </div>
          <p className="stats-section__intro">
            A snapshot of what you can find across Golden Crust.
          </p>
        </m.div>

        <m.div
          className="stats-section__grid"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          {stats.map((s) => (
            <m.div key={s.label} variants={staggerItem} className="stats-section__item">
              <Link to={s.link} className="stats-section__image-link" aria-label={`Explore ${s.label}`}>
                {/* cut-out: no background, the food floats on the gold */}
                <img
                  src={s.image}
                  alt=""
                  width={110}
                  height={90}
                  loading="lazy"
                  decoding="async"
                />
              </Link>
              <p className="stats-section__value">
                {s.loading ? (
                  <span role="status" aria-label={`Loading ${s.label}`}>…</span>
                ) : s.error ? (
                  <span role="status" aria-label={`${s.label} unavailable`}>—</span>
                ) : (
                  <CounterUp to={s.value} duration={2000} />
                )}
              </p>
              <p className="stats-section__label">{s.label}</p>
            </m.div>
          ))}
        </m.div>
      </div>
    </section>
  );
}
