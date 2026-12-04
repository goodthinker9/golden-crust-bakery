import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useJournalPosts } from '@/hooks/useJournal';
import { Skeleton } from '@/components/ui/Skeleton';
import { LazyImage } from '@/components/ui/LazyImage';
import { HomeDataNotice } from '@/components/home/HomeDataNotice';
import type { JournalPost } from '@/types/api';

function readingTime(body: string) {
  return Math.max(1, Math.round(body.trim().split(/\s+/).length / 200));
}

function publishedDate(post: JournalPost) {
  return post.published_at
    ? new Date(post.published_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    : null;
}

function StoryCard({ post, featured = false }: { post: JournalPost; featured?: boolean }) {
  return (
    <motion.article
      className={featured ? 'journal-story journal-story--featured' : 'journal-story'}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45 }}
    >
      <Link to={`/journal/${post.slug}`} aria-label={post.title} className="journal-story__image">
        <LazyImage
          src={post.cover_url ?? 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1000&q=80'}
          alt={post.title}
          width={featured ? 1200 : 600}
          height={featured ? 760 : 680}
          className="w-full h-full"
        />
        {post.tags[0] && <span className="journal-story__tag">{post.tags[0]}</span>}
      </Link>
      <div className="journal-story__copy">
        <p className="journal-story__meta">
          {publishedDate(post) && <time dateTime={post.published_at ?? undefined}>{publishedDate(post)}</time>}
          {publishedDate(post) && <span aria-hidden>·</span>}
          <span>{readingTime(post.body)} min read</span>
        </p>
        <Link to={`/journal/${post.slug}`} className="journal-story__title">
          {post.title}
        </Link>
        {post.excerpt && <p className="journal-story__excerpt">{post.excerpt}</p>}
        <Link to={`/journal/${post.slug}`} className="journal-story__read">
          Read the story <span aria-hidden>→</span>
        </Link>
      </div>
    </motion.article>
  );
}

export default function JournalSection() {
  const { data: posts = [], isLoading, isError, refetch } = useJournalPosts();
  const display = (posts as JournalPost[]).slice(0, 3);

  return (
    <section className="journal-section">
      <div className="journal-section__inner">
        <div className="journal-section__heading">
          <div>
            <p className="section-eyebrow mb-3">From the bakery</p>
            <h2 className="section-title">
              Flour on<br /><em>the keyboard.</em>
            </h2>
          </div>
          <div className="journal-section__aside">
            <p>Notes from the people who get up before the city.</p>
            <Link to="/journal">All stories <span aria-hidden>→</span></Link>
          </div>
        </div>

        {isError && display.length === 0 ? (
          <HomeDataNotice message="Journal articles couldn't be loaded." onRetry={() => { void refetch(); }} />
        ) : !isLoading && display.length === 0 ? (
          <HomeDataNotice message="There are no journal articles to show right now." />
        ) : isLoading ? (
          <div className="journal-layout">
            <div className="journal-story--featured">
              <Skeleton className="h-full min-h-80 rounded-2xl" />
            </div>
            <div className="journal-story-list">
              {[1, 2].map((index) => <Skeleton key={index} className="h-56 rounded-2xl" />)}
            </div>
          </div>
        ) : (
          <div className="journal-layout">
            {display[0] && <StoryCard post={display[0]} featured />}
            <div className="journal-story-list">
              {display.slice(1).map((post) => <StoryCard key={post.id} post={post} />)}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
