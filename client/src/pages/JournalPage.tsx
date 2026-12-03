import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useJournalPosts } from '@/hooks/useJournal';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { EditorialPageHero } from '@/components/layout/EditorialPageHero';
import { Chip } from '@/components/ui/Chip';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LazyImage } from '@/components/ui/LazyImage';
import { staggerContainer, staggerItem } from '@/lib/animations';
import type { JournalPost } from '@/types/api';

function readingTime(body: string) {
  const words = body.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}

export default function JournalPage() {
  const { data: posts = [], isLoading, isError, refetch } = useJournalPosts();
  const [activeTag, setActiveTag] = useState('all');

  const allTags = ['all', ...Array.from(new Set(posts.flatMap((p: JournalPost) => p.tags)))];
  const filtered = activeTag === 'all'
    ? posts
    : posts.filter((p: JournalPost) => p.tags.includes(activeTag));

  return (
    <PageTransition>
      <SEO
        title="Journal"
        description="Baking guides, coffee stories and behind-the-scenes dispatches from the Golden Crust kitchen."
      />

      <EditorialPageHero
        eyebrow="From the kitchen"
        title={<>Stories from<br /><em>before sunrise.</em></>}
        description="Baking notes, coffee stories and the small details that make a good morning."
        image="https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=1400&q=85"
        imageAlt="Fresh pastries ready for the morning"
        stamp="The bakery journal"
        stampDetail="Notes from our kitchen and coffee bar"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        {/* Tag filters */}
        {!isLoading && !isError && allTags.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-10" role="group" aria-label="Filter by tag">
            {allTags.map((tag) => (
              <button
                key={tag}
                onClick={() => setActiveTag(tag)}
                className={`px-4 py-1.5 rounded-full text-sm font-sans font-medium border transition-colors capitalize ${
                  activeTag === tag
                    ? 'bg-brown-900 text-cream-50 border-brown-900 dark:bg-cream-50 dark:text-brown-900 dark:border-cream-50'
                    : 'border-border text-text-secondary hover:border-accent hover:text-accent'
                }`}
                aria-pressed={activeTag === tag}
              >
                {tag}
              </button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-3xl overflow-hidden border border-border">
                <Skeleton className="w-full aspect-video" rounded="sm" />
                <div className="p-5 flex flex-col gap-3">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <ErrorState onRetry={refetch} />
        ) : filtered.length === 0 ? (
          <EmptyState title="No posts" description="Try a different tag." icon="📖" />
        ) : (
          <div>
            <motion.article
              key={filtered[0].id}
              variants={staggerItem}
              initial="hidden"
              animate="visible"
              className="mb-12 grid overflow-hidden rounded-[2rem] border border-border bg-surface shadow-card lg:grid-cols-[1.2fr_0.8fr]"
            >
              <Link to={`/journal/${filtered[0].slug}`} aria-label={filtered[0].title}>
                <LazyImage
                  src={filtered[0].cover_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1200&q=80'}
                  alt={filtered[0].title}
                  width={1200}
                  height={800}
                  className="aspect-[4/3] h-full w-full lg:aspect-auto"
                />
              </Link>
              <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">A story from the kitchen</p>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {filtered[0].tags.slice(0, 3).map((tag) => (
                    <Chip key={tag} label={tag} variant="muted" size="sm" />
                  ))}
                </div>
                <Link to={`/journal/${filtered[0].slug}`}>
                  <h2 className="font-display text-3xl leading-tight text-text-primary transition-colors hover:text-accent md:text-4xl">
                    {filtered[0].title}
                  </h2>
                </Link>
                {filtered[0].excerpt && (
                  <p className="mt-4 text-sm leading-relaxed text-text-secondary sm:text-base">{filtered[0].excerpt}</p>
                )}
                <div className="mt-6 flex items-center gap-3 text-xs text-text-muted">
                  {filtered[0].published_at && (
                    <time dateTime={filtered[0].published_at}>
                      {new Date(filtered[0].published_at).toLocaleDateString('en-GB', {
                        day: 'numeric', month: 'long', year: 'numeric',
                      })}
                    </time>
                  )}
                  <span>·</span>
                  <span>{readingTime(filtered[0].body)} min read</span>
                  <span aria-hidden>·</span>
                  <span>Read story →</span>
                </div>
              </div>
            </motion.article>

            {filtered.length > 1 && (
              <motion.div
                className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3"
                variants={staggerContainer}
                initial="hidden"
                animate="visible"
              >
                {filtered.slice(1).map((post: JournalPost) => (
                  <motion.article
                    key={post.id}
                    variants={staggerItem}
                    className="overflow-hidden rounded-3xl border border-border bg-surface shadow-card transition-shadow hover:shadow-card-hover"
                  >
                    <Link to={`/journal/${post.slug}`} aria-label={post.title}>
                      <LazyImage
                        src={post.cover_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=800&q=70'}
                        alt={post.title}
                        width={600}
                        height={450}
                        className="aspect-[4/3] w-full"
                      />
                    </Link>
                    <div className="p-6">
                      <div className="mb-3 flex flex-wrap gap-1.5">
                        {post.tags.slice(0, 3).map((tag) => (
                          <Chip key={tag} label={tag} variant="muted" size="sm" />
                        ))}
                      </div>
                      <Link to={`/journal/${post.slug}`}>
                        <h2 className="mb-2 font-display text-xl leading-tight text-text-primary transition-colors hover:text-accent md:text-2xl">
                          {post.title}
                        </h2>
                      </Link>
                      {post.excerpt && (
                        <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-text-muted">{post.excerpt}</p>
                      )}
                      <div className="flex items-center gap-3 text-xs text-text-muted">
                        {post.published_at && (
                          <time dateTime={post.published_at}>
                            {new Date(post.published_at).toLocaleDateString('en-GB', {
                              day: 'numeric', month: 'long', year: 'numeric',
                            })}
                          </time>
                        )}
                        <span>·</span>
                        <span>{readingTime(post.body)} min read</span>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </motion.div>
            )}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
