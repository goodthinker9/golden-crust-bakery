import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useJournalPost } from '@/hooks/useJournal';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { Chip } from '@/components/ui/Chip';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { LazyImage } from '@/components/ui/LazyImage';

function readingTime(body: string) {
  return Math.max(1, Math.round(body.trim().split(/\s+/).length / 200));
}

export default function JournalPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: post, isLoading, isError } = useJournalPost(slug ?? '');

  if (isLoading) {
    return (
      <PageTransition>
        <div className="max-w-2xl mx-auto px-4 py-16">
          <Skeleton className="w-full aspect-video rounded-3xl mb-8" />
          <Skeleton className="h-12 w-4/5 mb-4" />
          <Skeleton className="h-5 w-full mb-2" />
          <Skeleton className="h-5 w-5/6" />
        </div>
      </PageTransition>
    );
  }
  if (isError || !post) {
    return <PageTransition><div className="max-w-2xl mx-auto px-4 py-16"><ErrorState /></div></PageTransition>;
  }

  return (
    <PageTransition>
      <SEO
        title={post.title}
        description={post.excerpt ?? undefined}
        image={post.cover_url ?? undefined}
        type="article"
      />

      <article className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
        {/* Breadcrumb */}
        <nav className="text-xs text-text-muted mb-8 flex gap-2" aria-label="Breadcrumb">
          <Link to="/journal" className="hover:text-accent">Journal</Link>
          <span>/</span>
          <span className="text-text-secondary">{post.title}</span>
        </nav>

        {/* Meta */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {post.tags.map((t) => <Chip key={t} label={t} variant="muted" size="sm" />)}
        </div>

        <h1 className="font-display text-4xl md:text-5xl text-text-primary leading-tight mb-4">
          {post.title}
        </h1>

        <div className="flex gap-3 text-xs text-text-muted mb-8">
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

        {/* Cover */}
        {post.cover_url && (
          <LazyImage
            src={post.cover_url}
            alt={post.title}
            width={1400}
            height={700}
            className="w-full aspect-video rounded-3xl mb-10"
          />
        )}

        {/* Body (markdown) */}
        <div className="prose prose-lg max-w-none
          prose-headings:font-display prose-headings:text-text-primary
          prose-p:text-text-secondary prose-p:leading-relaxed
          prose-a:text-accent prose-a:no-underline hover:prose-a:underline
          prose-strong:text-text-primary prose-strong:font-semibold
          prose-code:text-brown-700 prose-code:bg-cream-100 prose-code:px-1 prose-code:rounded
          dark:prose-invert">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {post.body}
          </ReactMarkdown>
        </div>

        {/* Back link */}
        <div className="mt-16 pt-8 border-t border-border">
          <Link to="/journal" className="text-sm font-medium text-accent hover:underline">
            ← Back to the journal
          </Link>
        </div>
      </article>
    </PageTransition>
  );
}
