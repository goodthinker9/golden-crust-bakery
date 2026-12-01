import { useRef } from 'react';
import { motion } from 'framer-motion';
import { useReviews } from '@/hooks/useReviews';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Skeleton } from '@/components/ui/Skeleton';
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

// Fallback static reviews shown when API hasn't been seeded
const FALLBACK: Partial<Review>[] = [
  { id: '1', rating: 5, body: 'The croissants here are genuinely the best I\'ve had outside of Paris. Worth the early start.', profiles: { full_name: 'Emma W.' } },
  { id: '2', rating: 5, body: 'We ordered a birthday cake and it was absolutely stunning. Everyone kept asking who made it.', profiles: { full_name: 'James H.' } },
  { id: '3', rating: 5, body: 'The cardamom buns are dangerously good. I find myself making excuses to walk past Marylebone.', profiles: { full_name: 'Sofia R.' } },
  { id: '4', rating: 5, body: 'Best flat white in London by some margin. The Ethiopia Yirgacheffe is special.', profiles: { full_name: 'Daniel K.' } },
  { id: '5', rating: 4, body: 'The sourdough is exactly what good bread should be. Bought two loaves, gone by Sunday.', profiles: { full_name: 'Priya M.' } },
  { id: '6', rating: 5, body: 'The vegan chocolate fudge cake was incredible. You would never know it\'s plant-based.', profiles: { full_name: 'Tom L.' } },
];

export default function ReviewsSection() {
  const { data: reviews = [], isLoading } = useReviews(8);
  const display = reviews.length > 0 ? reviews : FALLBACK;
  const constraintsRef = useRef<HTMLDivElement>(null);

  return (
    <section className="py-20 px-4 sm:px-6 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <SectionHeader
          eyebrow="What our customers say"
          title="Notes from regulars"
          subtitle="Drag the cards. Five stars hurt less than a sold-out sign."
          className="mb-14"
        />

        <div ref={constraintsRef} className="relative">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-48 rounded-2xl" />
                ))
              : (display as (Review | Partial<Review>)[]).slice(0, 8).map((review, i) => (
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
                ))}
          </div>
        </div>
      </div>
    </section>
  );
}
