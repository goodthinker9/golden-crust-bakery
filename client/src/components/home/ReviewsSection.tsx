import { useRef } from 'react';
import { m } from 'framer-motion';
import { useReviews } from '@/hooks/useReviews';
import { useProducts } from '@/hooks/useProducts';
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
  const { data: products = [] } = useProducts();
  const constraintsRef = useRef<HTMLDivElement>(null);
  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
    : 0;

  return (
    <section className="reviews-section py-20 px-4 sm:px-6 overflow-hidden">
      <div className="max-w-6xl mx-auto">
        <div className="reviews-heading">
          <div>
            <p className="section-eyebrow mb-2">What people say</p>
            <h2 className="section-title">
              Notes left<br /><em>on the counter.</em>
            </h2>
          </div>
          {!isLoading && reviews.length > 0 && (
            <div className="reviews-summary">
              <p>Notes from the people who make time for a slower morning.</p>
              <div className="reviews-summary__rating">
                <span>{averageRating.toFixed(1)}</span>
                <StarRating rating={Math.round(averageRating)} />
              </div>
              <span className="reviews-summary__count">
                {reviews.length} recent {reviews.length === 1 ? 'note' : 'notes'}
              </span>
            </div>
          )}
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
                : reviews.slice(0, 8).map((review: Review, i) => {
                    const product = products.find((item) => item.id === review.product_id);

                    return (
                      <m.div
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
                        {product && (
                          <div className="review-note__product">
                            {product.image_url && (
                              <img
                                src={product.image_url}
                                alt=""
                                width={56}
                                height={40}
                                loading="lazy"
                                decoding="async"
                                onError={(event) => {
                                  event.currentTarget.style.display = 'none';
                                }}
                              />
                            )}
                            <p>
                              <span>From the counter</span>
                              <strong>{product.name}</strong>
                            </p>
                          </div>
                        )}
                      </m.div>
                    );
                  })}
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
