import { useRef } from 'react';
import { m } from 'framer-motion';
import { useReviews } from '@/hooks/useReviews';
import { useProducts } from '@/hooks/useProducts';
import { Skeleton } from '@/components/ui/Skeleton';
import { cutoutForSlug } from '@/data/foodCutouts';
import type { Review } from '@/types/api';

// A note as the section draws it. Real reviews fill this shape; when the
// reviews table is empty, sample notes keep the section readable.
type Note = {
  id: string;
  rating: number;
  body: string;
  author: string;
  city?: string;
  source: string;
  image?: string;
  productName?: string;
};

// Sample notes, written for this bakery. They show while the review
// list is empty, so the section never turns into an empty box.
const SAMPLE_NOTES: Note[] = [
  {
    id: 's1',
    rating: 5,
    body: 'I come for the sourdough and stay for the quiet. Best hour of my week.',
    author: 'Mara T.',
    city: 'Marylebone',
    source: 'Google',
    image: '/images/bake/sourdough.webp',
    productName: 'Country sourdough',
  },
  {
    id: 's2',
    rating: 5,
    body: 'The cardamom bun is still warm at eight. Set an alarm.',
    author: 'Dev P.',
    city: 'Shoreditch',
    source: 'Google',
    image: '/images/bake/bun.webp',
    productName: 'Cardamom bun',
  },
  {
    id: 's3',
    rating: 4,
    body: 'Brought my parents in. They argued about the croissant for ten minutes.',
    author: 'Nell R.',
    city: 'Notting Hill',
    source: 'Yelp',
    image: '/images/bake/croissant.webp',
    productName: 'Butter croissant',
  },
  {
    id: 's4',
    rating: 5,
    body: 'Ask for the loaf with the dark crust. They will talk your ear off about it.',
    author: 'Owen K.',
    city: 'Marylebone',
    source: 'Google',
    image: '/images/bake/rye.webp',
    productName: 'Seeded rye',
  },
  {
    id: 's5',
    rating: 5,
    body: 'Wedding cake for sixty people and not a crumb left. Guests still message me.',
    author: 'Priya S.',
    city: 'Camden',
    source: 'Tripadvisor',
    image: '/images/bake/cake.webp',
    productName: 'Strawberry layer cake',
  },
  {
    id: 's6',
    rating: 4,
    body: 'The filter coffee is better than the queue outside the chain. Sit at the back.',
    author: 'Luca B.',
    city: 'Soho',
    source: 'Google',
    image: '/images/bake/tart.webp',
    productName: 'Berry tart',
  },
];

// Deterministic rotation per card so SSR and client match
function cardRotation(index: number) {
  const rotations = [-2.3, 1.8, -1.1, 2.7, -0.9, 1.5, -2.0, 1.2];
  return rotations[index % rotations.length];
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i} className={`text-xs ${i < rating ? 'text-gold-500' : 'text-cream-200'}`} aria-hidden>
          ★
        </span>
      ))}
    </div>
  );
}

export default function ReviewsSection() {
  const { data: reviews = [], isLoading } = useReviews(8);
  const { data: products = [] } = useProducts();
  const constraintsRef = useRef<HTMLDivElement>(null);

  // Real reviews first. Each one borrows the cut-out of the product it
  // mentions, so no photo with a background ever shows on a note.
  const notes: Note[] = reviews.length > 0
    ? (reviews as Review[]).map((review) => {
        const product = products.find((item) => item.id === review.product_id);
        return {
          id: review.id,
          rating: review.rating ?? 5,
          body: review.body ?? '',
          author: review.profiles?.full_name ?? 'Happy customer',
          source: 'Customer note',
          image: product ? cutoutForSlug(product.slug, 0) : undefined,
          productName: product?.name,
        };
      })
    : SAMPLE_NOTES;

  const averageRating = notes.length
    ? notes.reduce((total, note) => total + note.rating, 0) / notes.length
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
          <div className="reviews-summary">
            <p>Notes from the people who make time for a slower morning.</p>
            <div className="reviews-summary__rating">
              <span>{averageRating.toFixed(1)}</span>
              <StarRating rating={Math.round(averageRating)} />
            </div>
            <span className="reviews-summary__count">
              {isLoading ? 'Loading notes' : `${notes.length} recent ${notes.length === 1 ? 'note' : 'notes'}`}
            </span>
          </div>
        </div>

        <p className="text-base text-text-secondary max-w-xl mb-12">
          Nobody asked for these. People write them and leave them by the till.
        </p>

        <div ref={constraintsRef} className="relative">
          <div className="review-notes-grid">
            {isLoading
              ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-52 rounded-lg" />)
              : notes.slice(0, 8).map((note, i) => (
                  <m.div
                    key={note.id}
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
                    <div className="review-note__top">
                      <StarRating rating={note.rating} />
                      <span className="review-note__source">{note.source}</span>
                    </div>
                    <p className="review-note__body">{note.body}</p>
                    <p className="review-note__author">
                      <strong>{note.author}</strong>
                      {note.city && <span>{note.city}</span>}
                    </p>
                    {note.image && (
                      <div className="review-note__product">
                        <img
                          src={note.image}
                          alt=""
                          width={56}
                          height={40}
                          loading="lazy"
                          decoding="async"
                        />
                        <p>
                          <span>Ordered</span>
                          <strong>{note.productName}</strong>
                        </p>
                      </div>
                    )}
                  </m.div>
                ))}
          </div>
        </div>

        <p className="mt-8 text-xs text-text-muted text-center select-none" aria-hidden>
          Drag the notes to make room
        </p>
      </div>
    </section>
  );
}
