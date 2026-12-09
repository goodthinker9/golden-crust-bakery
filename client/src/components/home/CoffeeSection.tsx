import { useState } from 'react';
import { Link } from 'react-router-dom';
import { m } from 'framer-motion';
import { useCoffee } from '@/hooks/useProducts';
import { Skeleton } from '@/components/ui/Skeleton';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import type { Product } from '@/types/api';

function BrewCalc() {
  const [cups, setCups] = useState(2);
  const coffeeG = Math.round(cups * 15);
  const waterMl = coffeeG * 16;

  return (
    <div className="brew-calc">
      <h3 className="brew-calc__title">Brew guide</h3>
      <p className="brew-calc__sub">How much coffee for how many cups.</p>
      <div className="brew-calc__row">
        <span className="brew-calc__label">Cups</span>
        <span className="brew-calc__value tabular-nums">{cups} cups</span>
      </div>
      <input
        type="range"
        min={1}
        max={6}
        value={cups}
        onChange={(event) => setCups(Number(event.target.value))}
        className="brew-calc__slider"
        aria-label={`${cups} cups`}
      />
      <div className="brew-calc__nums" aria-live="polite">
        {[
          { value: `${coffeeG}`, unit: 'g coffee' },
          { value: `${waterMl}`, unit: 'ml water' },
          { value: '1:16', unit: 'ratio' },
        ].map(({ value, unit }) => (
          <div key={unit} className="brew-calc__num">
            <m.span
              key={value}
              initial={{ opacity: 0.4, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="brew-calc__num-value"
            >
              {value}
            </m.span>
            <span className="brew-calc__num-unit">{unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CoffeeSection() {
  const { data: coffees = [], isLoading, isError, refetch } = useCoffee();
  const display = (coffees as Product[]).slice(0, 4);

  return (
    <section className="coffee-section">
      <div className="coffee-section__inner">
        <m.div
          className="coffee-section__art"
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.65 }}
          aria-label="Coffee brewed fresh at Golden Crust"
        >
          <img
            src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1000&q=85"
            alt="Freshly brewed coffee on the counter"
            width={1000}
            height={1200}
            loading="lazy"
            decoding="async"
            className="coffee-section__image"
          />
          <img
            src="https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=600&q=85"
            alt=""
            width={600}
            height={600}
            loading="lazy"
            decoding="async"
            className="coffee-section__image-inset"
          />
          <span className="coffee-section__stamp">A good cup<br />for the morning</span>
        </m.div>

        <div className="coffee-section__content">
          <p className="coffee-section__eyebrow">08:30 — Coffee</p>
          <h2 className="coffee-section__title">
            A good cup.<br />
            <em>Made for mornings.</em>
          </h2>
          <p className="coffee-section__intro">
            Thoughtful coffee, brewed fresh. Find your usual, or take a bag home.
          </p>
          <Link to="/coffee" className="coffee-section__cta">
            Buy beans <span aria-hidden>→</span>
          </Link>

          <div className="coffee-section__products">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="coffee-section__product-skeleton">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              ))
            ) : isError && display.length === 0 ? (
              <div className="coffee-section__notice">
                <HomeDataNotice message="Coffee options couldn't be loaded." onRetry={() => { void refetch(); }} />
              </div>
            ) : display.length === 0 ? (
              <div className="coffee-section__notice">
                <HomeDataNotice message="No coffees available right now." />
              </div>
            ) : (
              display.map((coffee) => {
                const tasting = coffee.tags
                  .filter((tag) => !['coffee', 'vegan', 'morning', 'seasonal'].includes(tag))
                  .slice(0, 3);
                return (
                  <Link key={coffee.id} to={`/coffee/${coffee.slug}`} className="coffee-section__product">
                    <span className="coffee-section__product-name">{coffee.name}</span>
                    <span className="coffee-section__product-price">£{coffee.price.toFixed(2)}</span>
                    {tasting.length > 0 && (
                      <span className="coffee-section__product-notes">{tasting.join(' · ')}</span>
                    )}
                  </Link>
                );
              })
            )}
          </div>
          <BrewCalc />
        </div>
      </div>
    </section>
  );
}
