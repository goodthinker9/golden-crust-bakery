import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useJournalPosts } from '@/hooks/useJournal';
import { Skeleton } from '@/components/ui/Skeleton';
import { LazyImage } from '@/components/ui/LazyImage';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import { staggerContainer, staggerItem } from '@/lib/animations';
import type { JournalPost } from '@/types/api';

function readingTime(body: string) {
  return Math.max(1, Math.round(body.trim().split(/\s+/).length / 200));
}

export default function JournalSection() {
  const { data: posts = [], isLoading, isError, refetch } = useJournalPosts();
  const display = (posts as JournalPost[]).slice(0, 3);

  return (
    <section className="py-20 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-end justify-between gap-4 mb-12 flex-wrap">
          <div>
            <p className="section-eyebrow mb-2">From the bakery</p>
            <h2 className="font-display text-5xl md:text-6xl text-text-primary leading-[0.95] tracking-tight">
              Flour on<br /><em>the keyboard.</em>
            </h2>
          </div>
          <Link to="/journal" className="text-sm font-medium text-accent hover:underline shrink-0 self-end">
            All stories →
          </Link>
        </div>

        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          {isError && display.length === 0
            ? <HomeDataNotice message="Journal articles couldn't be loaded." onRetry={() => { void refetch(); }} />
            : !isLoading && display.length === 0
              ? <HomeDataNotice message="There are no journal articles to show right now." />
              : isLoading
            ? Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="rounded-3xl overflow-hidden border border-border">
                  <Skeleton className="w-full aspect-video" rounded="sm" />
                  <div className="p-5 flex flex-col gap-3">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </div>
              ))
            : display.map((post) => (
                <motion.article
                  key={post.id}
                  variants={staggerItem}
                  className="bg-surface rounded-3xl border border-border overflow-hidden shadow-card hover:shadow-card-hover transition-shadow"
                >
                  <Link to={`/journal/${post.slug}`} aria-label={post.title}>
                    <LazyImage
                      src={post.cover_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=800&q=70'}
                      alt={post.title}
                      width={800}
                      height={500}
                      className="w-full aspect-video"
                    />
                  </Link>
                  <div className="p-5">
                    <Link to={`/journal/${post.slug}`}>
                      <h3 className="font-display text-xl text-text-primary hover:text-accent transition-colors leading-tight mb-2">
                        {post.title}
                      </h3>
                    </Link>
                    {post.excerpt && (
                      <p className="text-sm text-text-muted leading-relaxed line-clamp-2 mb-3">{post.excerpt}</p>
                    )}
                    <div className="flex gap-2 text-xs text-text-muted">
                      {post.published_at && (
                        <time dateTime={post.published_at}>
                          {new Date(post.published_at).toLocaleDateString('en-GB', {
                            day: 'numeric', month: 'short',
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
      </div>
    </section>
  );
}
