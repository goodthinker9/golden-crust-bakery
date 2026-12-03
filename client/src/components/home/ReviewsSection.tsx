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

const FALLBACK: Array<Partial<Review> & { source?: string }> = [
  { id: '1', rating: 5, body: "I plan my mornings around the cardamom buns. If you come after ten they are gone.", profiles: { full_name: 'Emma W.' }, source: 'Google' },
  { id: '2', rating: 5, body: "The best sourdough in London. I have stopped baking my own.", profiles: { full_name: 'Jonas B.' }, source: 'Google' },
  { id: '3', rating: 5, body: "A proper flat white, poured without a hurry. I came back three days in a row.", profiles: { full_name: 'Mei T.' }, source: 'Tripadvisor' },
  { id: '4', rating: 5, body: "They made our wedding cake and people still ask me about it.", profiles: { full_name: 'Sara K.' }, source: 'Google' },
  { id: '5', rating: 5, body: "Warm croissant, strong coffee, nobody rushing you. That is the whole idea.", profiles: { full_name: 'David R.' }, source: 'Yelp' },
  { id: '6', rating: 5, body: "The vegan chocolate fudge cake is worth planning a birthday around.", profiles: { full_name: 'Priya M.' }, source: 'Google' },
];

export default function ReviewsSection() {
  const { data: reviews = [], isLoading, isError, refetch } = useReviews(8);
  const display = reviews.length > 0 ? reviews.slice(0, 8) : FALLBACK;
  const constraintsRef = useRef<HTMLDivElement>(null);

  return (
    <section className="py-20 px-4 sm:px-6 overflow-hidden">
      <div className="max-w-6xl mx-auto">

        <p className="section-eyebrow mb-2">What people say</p>

        <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-4 mb-4">
          <h2 className="section-title">
            Notes left<br /><em>on the counter.</em>
          </h2>
          <p className="text-sm text-text-muted md:text-right">
            4.9 on Google · 2,100+ reviews · baking since 2015
          </p>
        </div>

        <p className="text-base text-text-secondary max-w-xl mb-12">
          Nobody asked for these. People write them and leave them by the till.
        </p>

        <div ref={constraintsRef} className="relative">
          {isError && reviews.length === 0 ? (
            <HomeDataNotice message="Reviews couldn't be loaded." onRetry={() => { void refetch(); }} />
          ) : !isLoading && reviews.length === 0 && FALLBACK.length === 0 ? (
            <HomeDataNotice message="Reviews will appear here once available." />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              {isLoading
                ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-lg" />)
                : (display as Array<Partial<Review> & { source?: string }>).slice(0, 8).map((review, i) => (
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
                    className="review-note"
                  >
                    <StarRating rating={review.rating ?? 5} />
                    <p className="review-note__source">{review.source ?? 'Google'}</p>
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
          Drag the notes around
        </p>
      </div>
    </section>
  );
}
