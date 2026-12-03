import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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
        type="range" min={1} max={8} value={cups}
        onChange={(e) => setCups(+e.target.value)}
        className="brew-calc__slider"
        aria-label={`${cups} cups`}
      />

      <div className="brew-calc__nums">
        {[
          { v: `${coffeeG}`, u: 'g coffee' },
          { v: `${waterMl}`, u: 'ml water' },
          { v: '1:16', u: 'ratio' },
        ].map(({ v, u }) => (
          <div key={u} className="brew-calc__num">
            <motion.span key={v} initial={{ opacity: 0.4, y: -4 }} animate={{ opacity: 1, y: 0 }}
              className="brew-calc__num-value"
            >{v}</motion.span>
            <span className="brew-calc__num-unit">{u}</span>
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
    <section className="section-alt py-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">

        {/* Eyebrow */}
        <p className="section-eyebrow mb-2">08:30 — Coffee</p>

        <div className="grid md:grid-cols-[1fr_auto] gap-14 items-start">
          {/* Left: headline + coffee list */}
          <div>
            <h2 className="section-title mb-10">
              Roasted on Tuesdays.<br /><em>Poured all week.</em>
            </h2>

            {isLoading ? (
              <div className="flex flex-col divide-y divide-border">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="py-5 flex gap-6">
                    <Skeleton className="h-5 w-40" /><Skeleton className="h-5 w-16 ml-auto" />
                  </div>
                ))}
              </div>
            ) : isError && display.length === 0 ? (
              <HomeDataNotice message="Coffee options couldn't be loaded." onRetry={() => { void refetch(); }} />
            ) : display.length === 0 ? (
              <HomeDataNotice message="No coffees available right now." />
            ) : (
              <div className="flex flex-col divide-y divide-border/60">
                {display.map((coffee) => {
                  const tasting = coffee.tags.filter(t =>
                    !['coffee','vegan','morning','seasonal'].includes(t)
                  ).slice(0, 3);
                  return (
                    <div key={coffee.id} className="group flex items-baseline gap-3 py-5">
                      <Link
                        to={`/coffee/${coffee.slug}`}
                        className="font-display text-xl text-text-primary hover:text-accent transition-colors"
                      >
                        {coffee.name}
                      </Link>
                      {tasting.length > 0 && (
                        <span className="hidden sm:flex items-center gap-1 text-xs text-text-muted italic">
                          {tasting.map((t, i) => (
                            <span key={t}>{i > 0 && <span className="mx-0.5 not-italic text-cream-200">·</span>}{t}</span>
                          ))}
                        </span>
                      )}
                      <span className="ml-auto font-sans text-sm font-medium text-text-secondary tabular-nums shrink-0">
                        £{coffee.price.toFixed(2)}
                      </span>
                      <Link
                        to={`/coffee/${coffee.slug}`}
                        className="shrink-0 text-xs text-accent opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        See the coffee →
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}

            <Link to="/coffee" className="inline-block mt-7 text-sm font-medium text-accent hover:underline">
              Buy beans →
            </Link>
          </div>

          {/* Right: brew calc */}
          <div className="md:w-64 lg:w-80 shrink-0">
            <BrewCalc />
          </div>
        </div>
      </div>
    </section>
  );
}
