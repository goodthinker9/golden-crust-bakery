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
      image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=120&q=70',
      link: '/menu',
    },
    {
      value: cakes.length,
      loading: cakesLoading,
      error: cakesError,
      label: 'cakes to order',
      image: 'https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=120&q=70',
      link: '/cakes',
    },
    {
      value: coffees.length,
      loading: coffeeLoading,
      error: coffeeError,
      label: 'coffee choices',
      image: 'https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=120&q=70',
      link: '/coffee',
    },
    {
      value: branches.length,
      loading: branchesLoading,
      error: branchesError,
      label: 'London bakeries',
      image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=120&q=70',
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
                <img
                  src={s.image}
                  alt=""
                  width={100}
                  height={100}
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
