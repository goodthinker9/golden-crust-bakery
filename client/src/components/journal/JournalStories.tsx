import { Link } from 'react-router-dom';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { LazyImage } from '@/components/ui/LazyImage';
import type { JournalPost } from '@/types/api';
import { storyMeta } from './journalData';

const FALLBACK_COVER = '/images/locations/loc-marylebone.webp';

interface StoryCardProps {
  post: JournalPost;
  featured?: boolean;
  index?: number;
}

function StoryCard({ post, featured = false, index = 0 }: StoryCardProps) {
  const cover = post.cover_url ?? FALLBACK_COVER;
  const size = featured ? 1000 : 560;

  return (
    <m.article
      className={`jrn-story ${featured ? 'jrn-story--featured' : ''}`}
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.5, delay: index * 0.06, ease: [0.19, 1, 0.22, 1] }}
    >
      <Link to={`/journal/${post.slug}`} className="jrn-story__media" tabIndex={-1} aria-hidden>
        <LazyImage
          src={cover}
          alt=""
          width={size}
          height={featured ? Math.round(size * 0.72) : Math.round(size * 0.78)}
          className="jrn-story__image"
        />
        {featured && <span className="jrn-story__badge">Latest</span>}
        {!featured && post.tags[0] && <span className="jrn-story__badge">{post.tags[0]}</span>}
      </Link>

      <div className="jrn-story__copy">
        <p className="jrn-story__meta">{storyMeta(post)}</p>
        <h2 className="jrn-story__title">
          <Link to={`/journal/${post.slug}`}>{post.title}</Link>
        </h2>
        {post.excerpt && <p className="jrn-story__excerpt">{post.excerpt}</p>}
        <Link to={`/journal/${post.slug}`} className="jrn-story__read">
          Read the story
          <span className="jrn-story__arrow" aria-hidden>
            →
          </span>
        </Link>
      </div>
    </m.article>
  );
}

interface JournalStoriesProps {
  posts: JournalPost[];
  activeTag: string;
  onReset: () => void;
}

export function JournalStories({ posts, activeTag, onReset }: JournalStoriesProps) {
  const reduce = useReducedMotion();

  if (posts.length === 0) {
    return (
      <div className="jrn-empty">
        <p className="jrn-empty__title">No stories here yet.</p>
        <p className="jrn-empty__text">This shelf is empty. Try another topic.</p>
        <button type="button" className="jrn-empty__reset" onClick={onReset}>
          All stories
          <span aria-hidden>→</span>
        </button>
      </div>
    );
  }

  const [lead, ...rest] = posts;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.div
        key={activeTag}
        className={`jrn-stories ${rest.length === 0 ? 'jrn-stories--single' : ''}`}
        layout={!reduce}
      >
        <div className="jrn-stories__lead">
          <StoryCard post={lead} featured />
        </div>

        {rest.length > 0 && (
          <div className="jrn-stories__side">
            {rest.slice(0, 3).map((post, index) => (
              <StoryCard key={post.id} post={post} index={index + 1} />
            ))}
          </div>
        )}
      </m.div>
    </AnimatePresence>
  );
}
