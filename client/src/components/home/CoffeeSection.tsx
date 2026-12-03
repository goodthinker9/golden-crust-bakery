import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useCoffee } from '@/hooks/useProducts';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { LazyImage } from '@/components/ui/LazyImage';
import { Skeleton } from '@/components/ui/Skeleton';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import { staggerContainer, staggerItem } from '@/lib/animations';
import type { Product } from '@/types/api';

function BrewCalc() {
  const [cups, setCups] = useState(2);
  const coffeeG = Math.round(cups * 15);
  const waterMl = coffeeG * 16;
  return (
    <div className="bg-brown-900 dark:bg-brown-800 rounded-3xl p-7 text-cream-50">
      <h4 className="font-display text-xl mb-1">Brew guide</h4>
      <p className="text-xs text-brown-400 mb-5">V60 · 1:16 ratio</p>
      <div className="flex justify-between text-xs text-brown-400 mb-1">
        <span>Cups</span>
        <span className="tabular-nums font-semibold text-gold-400">{cups}</span>
      </div>
      <input
        type="range" min={1} max={8} value={cups}
        onChange={(e) => setCups(+e.target.value)}
        className="w-full accent-gold-400 mb-5"
        aria-label="Cups"
      />
      <div className="grid grid-cols-2 gap-3">
        {[{ label: 'Coffee', val: `${coffeeG}g` }, { label: 'Water (93°C)', val: `${waterMl}ml` }].map(({ label, val }) => (
          <div key={label} className="bg-brown-800 dark:bg-brown-700 rounded-2xl p-4 text-center">
            <motion.p key={val} initial={{ opacity: 0.5, y: -4 }} animate={{ opacity: 1, y: 0 }}
              className="font-display text-3xl text-gold-400 tabular-nums"
            >{val}</motion.p>
            <p className="text-xs text-brown-400 mt-1">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CoffeeSection() {
  const {
    data: coffees = [],
    isLoading,
    isError,
    refetch,
  } = useCoffee();
  const display = coffees.slice(0, 4);

  return (
    <section className="bg-cream-100 dark:bg-brown-800 py-20 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="grid md:grid-cols-2 gap-16 items-start">
          <div>
            <SectionHeader
              eyebrow="08:30 — Coffee"
              title={<>Roasted on Tuesdays.<br /><em>Poured all week.</em></>}
              subtitle="Single-origin roasts, made to order. On the bar every day, and in a bag to take home."
              className="mb-10"
            />

            <motion.div
              className="flex flex-col gap-4"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              {isLoading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex gap-4 p-4 bg-surface rounded-2xl border border-border">
                      <Skeleton className="w-16 h-16 rounded-xl" />
                      <div className="flex-1 flex flex-col gap-2">
                        <Skeleton className="h-5 w-2/3" />
                        <Skeleton className="h-4 w-full" />
                      </div>
                    </div>
                  ))
                : isError && display.length === 0
                  ? <HomeDataNotice message="Coffee options couldn't be loaded." onRetry={() => { void refetch(); }} />
                  : display.length === 0
                    ? <HomeDataNotice message="There are no coffees to show right now." />
                    : (display as Product[]).map((coffee) => (
                    <motion.div
                      key={coffee.id}
                      variants={staggerItem}
                      className="flex gap-4 p-4 bg-surface rounded-2xl border border-border hover:shadow-card transition-shadow"
                    >
                      <LazyImage
                        src={coffee.image_url ?? 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=200&q=70'}
                        alt={coffee.name}
                        width={64}
                        height={64}
                        className="w-16 h-16 rounded-xl shrink-0"
                      />
                      <div className="flex flex-col gap-1 flex-1">
                        <Link to={`/coffee/${coffee.slug}`} className="font-display text-lg text-text-primary hover:text-accent transition-colors">
                          {coffee.name}
                        </Link>
                        {coffee.description && (
                          <p className="text-xs text-text-muted line-clamp-2">{coffee.description}</p>
                        )}
                        <span className="text-sm font-semibold text-text-primary">£{coffee.price.toFixed(2)}</span>
                      </div>
                    </motion.div>
                    ))}
            </motion.div>

            <div className="mt-6">
              <Link to="/coffee" className="text-sm font-medium text-accent hover:underline">
                See all coffees →
              </Link>
            </div>
          </div>

          <div>
            <BrewCalc />
          </div>
        </div>
      </div>
    </section>
  );
}
