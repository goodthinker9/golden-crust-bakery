import { useRef } from 'react';
import { motion } from 'framer-motion';
import { useReviews } from '@/hooks/useReviews';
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
        <span key={i} className={`text-xs ${i < rating ? 'text-gold-500' : 'text-cream-200'}`} aria-hidden>
          ★
        </span>
      ))}
    </div>
  );
}

export default function ReviewsSection() {
  const { data: reviews = [], isLoading, isError, refetch } = useReviews(8);
  const constraintsRef = useRef<HTMLDivElement>(null);

  return (
    <section className="py-20 px-4 sm:px-6 overflow-hidden">
      <div className="max-w-6xl mx-auto">

        <p className="section-eyebrow mb-2">What people say</p>

        <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-4 mb-4">
          <h2 className="section-title">
            Notes left<br /><em>on the counter.</em>
          </h2>
          <p className="text-sm text-text-muted md:max-w-sm md:text-right">
            Notes from the people who make time for a slower morning.
          </p>
        </div>

        <p className="text-base text-text-secondary max-w-xl mb-12">
          Nobody asked for these. People write them and leave them by the till.
        </p>

        <div ref={constraintsRef} className="relative">
          {isError && reviews.length === 0 ? (
            <HomeDataNotice message="Reviews couldn't be loaded." onRetry={() => { void refetch(); }} />
          ) : !isLoading && reviews.length === 0 ? (
            <HomeDataNotice message="Customer notes will appear here when reviews are available." />
          ) : (
            <div className="review-notes-grid">
              {isLoading
                ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-52 rounded-lg" />)
                : reviews.slice(0, 8).map((review: Review, i) => (
                  <motion.div
                    key={review.id}
                    drag
                    dragConstraints={constraintsRef}
                    dragElastic={0.15}
                    dragMomentum={false}
                    whileDrag={{ scale: 1.05, zIndex: 10, cursor: 'grabbing' }}
                    whileHover={{ scale: 1.02 }}
                    initial={{ opacity: 0, y: 18, rotate: cardRotation(i) }}
                    whileInView={{ opacity: 1, y: 0, rotate: cardRotation(i) }}
                    viewport={{ once: true, amount: 0.1 }}
                    style={{ rotate: cardRotation(i) }}
                    className="review-note"
                  >
                    <StarRating rating={review.rating ?? 5} />
                    <p className="review-note__source">Customer note</p>
                    {review.body && (
                      <p className="review-note__body">
                        {review.body}
                      </p>
                    )}
                    <p className="review-note__author">
                      — {review.profiles?.full_name ?? 'Happy customer'}
                    </p>
                  </motion.div>
                ))}
            </div>
          )}
        </div>

        <p className="mt-8 text-xs text-text-muted text-center select-none" aria-hidden>
          Drag the notes to make room
        </p>
      </div>
    </section>
  );
}
