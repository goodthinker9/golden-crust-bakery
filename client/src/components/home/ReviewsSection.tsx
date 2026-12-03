import { useRef } from 'react';
import { motion } from 'framer-motion';
import { useReviews } from '@/hooks/useReviews';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import type { Review } from '@/types/api';

// Deterministic rotation per card so SSR and client match
function cardRotation(index: number) {
  const rotations = [-2.3, 1.8, -1.1, 2.7, -0.9, 1.5, -2.0, 1.2];
  return rotations[index % rotations.length];
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} className={`text-sm ${i < rating ? 'text-gold-500' : 'text-cream-200 dark:text-brown-600'}`} aria-hidden>
          ★
        </span>
      ))}
    </div>
  );
}

export default function ReviewsSection() {
  const { data: reviews = [], isLoading, isError, refetch } = useReviews(8);
  const display = reviews.slice(0, 8);
  const constraintsRef = useRef<HTMLDivElement>(null);

  return (
    <section className="py-20 px-4 sm:px-6 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          eyebrow="What people say"
          title={<>Notes left<br /><em>on the counter.</em></>}
          subtitle="Nobody asked for these. People write them and leave them by the till."
          className="mb-6"
        />

        {/* Attribution */}
        <p className="text-sm text-text-muted mb-10">
          4.9 on Google · 2,100+ reviews · baking since 2015
        </p>

        <div ref={constraintsRef} className="relative">
          {isError && display.length === 0 ? (
            <HomeDataNotice message="Customer reviews couldn't be loaded." onRetry={() => { void refetch(); }} />
          ) : !isLoading && display.length === 0 ? (
            <HomeDataNotice message="Customer reviews will appear here once they are available." />
          ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-48 rounded-2xl" />
                ))
              : display.map((review: Review, i) => (
                  <motion.div
                    key={review.id ?? i}
                    drag
                    dragConstraints={constraintsRef}
                    dragElastic={0.15}
                    dragMomentum={false}
                    whileDrag={{ scale: 1.05, zIndex: 10, cursor: 'grabbing' }}
                    whileHover={{ scale: 1.02 }}
                    initial={{ rotate: cardRotation(i) }}
                    style={{ rotate: cardRotation(i) }}
                    className="bg-cream-50 dark:bg-brown-800 border border-cream-200 dark:border-brown-700 rounded-2xl p-5 shadow-card cursor-grab select-none flex flex-col gap-3"
                  >
                    <StarRating rating={review.rating ?? 5} />
                    {review.body && (
                      <p className="text-sm text-text-secondary leading-relaxed line-clamp-4">
                        "{review.body}"
                      </p>
                    )}
                    <p className="text-xs font-medium text-text-muted mt-auto">
                      — {review.profiles?.full_name ?? 'Happy customer'}
                    </p>
                  </motion.div>
                )                )}
          </div>
          )}
        </div>
        {/* Hint */}
        <p className="mt-6 text-xs text-text-muted text-center select-none" aria-hidden>
          Drag the notes around
        </p>
      </div>
    </section>
  );
}
