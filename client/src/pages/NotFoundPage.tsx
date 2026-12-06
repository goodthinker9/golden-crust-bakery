import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PageTransition } from '@/components/layout/PageTransition';
import { SEO } from '@/components/ui/SEO';
import { useProducts } from '@/hooks/useProducts';
import { LazyImage } from '@/components/ui/LazyImage';
import type { Product } from '@/types/api';

export default function NotFoundPage() {
  const { data: products = [] } = useProducts({ category: 'pastries' });
  const still = (products as Product[]).slice(0, 3);

  return (
    <PageTransition>
      <SEO title="Sold out — page not found" noIndex />
      <div className="min-h-[90dvh] flex flex-col px-4 sm:px-6">
        {/* Main message */}
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-6 py-20">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="font-sans text-xs font-semibold uppercase tracking-widest text-text-muted"
          >
            12:00 — Nothing left
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <h1 className="font-display text-6xl sm:text-7xl md:text-8xl text-text-primary leading-none tracking-tight">
              Sold out.
            </h1>
            <p className="font-sans text-base text-text-muted mt-3">
              404 · gone by noon
            </p>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.4 }}
            className="font-sans text-text-secondary max-w-sm text-balance"
          >
            This page was eaten. Try the menu — most of it is still warm.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45, duration: 0.4 }}
            className="flex gap-3 flex-wrap justify-center"
          >
            <Link
              to="/"
              className="inline-flex items-center h-11 px-6 rounded-full bg-brown-900 text-cream-50 font-sans font-medium text-sm hover:bg-brown-700 transition-colors"
            >
              Back home
            </Link>
            <Link
              to="/menu"
              className="inline-flex items-center h-11 px-6 rounded-full border border-border text-text-primary font-sans font-medium text-sm hover:border-accent hover:text-accent transition-colors"
            >
              See the menu
            </Link>
          </motion.div>
        </div>

        {/* Still on the counter */}
        {still.length > 0 && (
          <div className="max-w-3xl w-full mx-auto pb-20">
            <p className="font-sans text-xs font-semibold uppercase tracking-widest text-text-muted mb-6">
              Still on the counter
            </p>
            <div className="flex flex-wrap gap-4">
              {still.map((p) => (
                <Link
                  key={p.id}
                  to={`/menu/${p.slug}`}
                  className="flex items-center gap-3 p-3 bg-surface border border-border rounded-2xl hover:border-accent/60 transition-colors group"
                >
                  <LazyImage
                    src={p.image_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=120&q=70'}
                    alt={p.name}
                    width={48}
                    height={48}
                    className="w-12 h-12 rounded-xl shrink-0"
                  />
                  <div>
                    <p className="font-sans font-medium text-sm text-text-primary group-hover:text-accent transition-colors">
                      {p.name}
                    </p>
                    <p className="font-sans text-xs text-text-muted">£{p.price.toFixed(2)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
