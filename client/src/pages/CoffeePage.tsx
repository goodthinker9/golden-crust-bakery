import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useCoffee } from '@/hooks/useProducts';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Chip } from '@/components/ui/Chip';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { LazyImage } from '@/components/ui/LazyImage';
import { staggerContainer, staggerItem, fadeUp } from '@/lib/animations';
import type { Product } from '@/types/api';

function BrewCalculator() {
  const [cups, setCups] = useState(2);
  const coffeeG = Math.round(cups * 15); // ~15g per cup for filter
  const waterMl = coffeeG * 16;          // 1:16 ratio

  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true }}
      className="bg-brown-900 text-cream-50 rounded-3xl p-8 max-w-md mx-auto"
    >
      <h3 className="font-display text-2xl mb-2">Brew guide calculator</h3>
      <p className="text-brown-400 text-sm mb-6">V60 filter at a 1:16 ratio</p>

      <div className="mb-6">
        <div className="flex justify-between mb-2">
          <label htmlFor="cups-slider" className="text-sm font-sans font-medium">
            Cups: <span className="text-gold-400 font-semibold tabular-nums">{cups}</span>
          </label>
        </div>
        <input
          id="cups-slider"
          type="range"
          min={1}
          max={8}
          value={cups}
          onChange={(e) => setCups(Number(e.target.value))}
          className="w-full accent-gold-400"
          aria-label="Number of cups"
        />
        <div className="flex justify-between text-xs text-brown-400 mt-1">
          <span>1 cup</span><span>8 cups</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-brown-800 rounded-2xl p-4 text-center">
          <motion.p
            key={coffeeG}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-display text-4xl text-gold-400 tabular-nums"
          >
            {coffeeG}g
          </motion.p>
          <p className="text-xs text-brown-400 mt-1">Coffee</p>
        </div>
        <div className="bg-brown-800 rounded-2xl p-4 text-center">
          <motion.p
            key={waterMl}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-display text-4xl text-gold-400 tabular-nums"
          >
            {waterMl}ml
          </motion.p>
          <p className="text-xs text-brown-400 mt-1">Water (93°C)</p>
        </div>
      </div>

      <p className="text-xs text-brown-400 mt-4 text-center">
        Grind medium-fine · Bloom 30s with 2× coffee weight water · Total brew 3–4 min
      </p>
    </motion.div>
  );
}

const ROAST_COLOURS: Record<string, string> = {
  light: 'bg-amber-100 text-amber-800',
  medium: 'bg-orange-100 text-orange-800',
  dark: 'bg-brown-700 text-cream-100',
};

export default function CoffeePage() {
  const { data: coffees = [], isLoading, isError, refetch } = useCoffee();

  return (
    <PageTransition>
      <SEO
        title="Coffee"
        description="Single-origin espresso and seasonal filter coffees. Ethiopia Yirgacheffe on espresso right now."
      />

      {/* Hero */}
      <section className="relative bg-brown-900 text-cream-50 py-24 px-4 sm:px-6 overflow-hidden">
        <div className="absolute inset-0 opacity-20"
          style={{ backgroundImage: 'radial-gradient(circle at 70% 50%, #b5832a 0%, transparent 60%)' }}
        />
        <div className="relative max-w-3xl mx-auto text-center">
          <p className="text-xs tracking-widest uppercase text-brown-400 mb-4 font-sans">
            Single-origin · Seasonally changing
          </p>
          <h1 className="font-display text-5xl md:text-7xl text-cream-50 leading-tight mb-6">
            Coffee worth<br /><em className="text-gold-400">lingering for.</em>
          </h1>
          <p className="text-brown-400 text-lg max-w-lg mx-auto">
            We rotate our espresso blend every six weeks, chasing the best lots from farms
            we know. Right now it's Ethiopia Yirgacheffe — bright, floral, clean.
          </p>
        </div>
      </section>

      {/* Coffee list */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <SectionHeader eyebrow="On the counter" title="What's available" className="mb-10" />

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-4 p-5 bg-surface rounded-2xl border border-border">
                <Skeleton className="w-24 h-24 rounded-2xl" rounded="lg" />
                <div className="flex-1 flex flex-col gap-2">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <ErrorState onRetry={refetch} />
        ) : (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {coffees.map((coffee: Product) => {
              const roast = coffee.tags.find((t) => ['light', 'medium', 'dark'].includes(t));
              return (
                <motion.article
                  key={coffee.id}
                  variants={staggerItem}
                  className="flex gap-5 p-5 bg-surface rounded-2xl border border-border hover:shadow-card-hover transition-shadow"
                >
                  <LazyImage
                    src={coffee.image_url ?? 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&q=70'}
                    alt={coffee.name}
                    width={96}
                    height={96}
                    className="w-24 h-24 rounded-2xl shrink-0"
                  />
                  <div className="flex flex-col gap-1.5 flex-1">
                    <div className="flex gap-2 items-center flex-wrap">
                      {coffee.is_vegan && <Chip label="Vegan" variant="green" size="sm" />}
                      {roast && (
                        <span className={`text-2xs px-2 py-0.5 rounded-full font-sans font-medium capitalize ${ROAST_COLOURS[roast] ?? 'bg-cream-200 text-brown-700'}`}>
                          {roast} roast
                        </span>
                      )}
                    </div>
                    <Link to={`/coffee/${coffee.slug}`}>
                      <h3 className="font-display text-xl text-text-primary hover:text-accent transition-colors">
                        {coffee.name}
                      </h3>
                    </Link>
                    {coffee.description && (
                      <p className="text-xs text-text-muted line-clamp-2 leading-relaxed">{coffee.description}</p>
                    )}
                    <span className="font-sans font-semibold text-text-primary mt-auto">
                      £{coffee.price.toFixed(2)}
                    </span>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        )}
      </div>

      {/* Brew calculator */}
      <div className="bg-cream-100 dark:bg-brown-800 py-16 px-4 sm:px-6">
        <SectionHeader eyebrow="Take it home" title="Brew your own" align="center" className="mb-10" />
        <BrewCalculator />
      </div>
    </PageTransition>
  );
}
