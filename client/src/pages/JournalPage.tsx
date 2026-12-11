import { useMemo, useState } from 'react';
import { useJournalPosts } from '@/hooks/useJournal';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import type { JournalPost } from '@/types/api';
import { DEMO_POSTS } from '@/components/journal/journalData';
import { JournalHero } from '@/components/journal/JournalHero';
import { JournalFilters } from '@/components/journal/JournalFilters';
import { JournalStories } from '@/components/journal/JournalStories';
import { JournalCta } from '@/components/journal/JournalCta';

export default function JournalPage() {
  const { data } = useJournalPosts();
  const [activeTag, setActiveTag] = useState('all');

  const posts: JournalPost[] = data && data.length > 0 ? data : DEMO_POSTS;

  const tags = useMemo(
    () => ['all', ...Array.from(new Set(posts.flatMap((post) => post.tags)))],
    [posts],
  );

  const counts = useMemo(() => {
    const next: Record<string, number> = { all: posts.length };
    for (const tag of tags) {
      if (tag === 'all') continue;
      next[tag] = posts.filter((post) => post.tags.includes(tag)).length;
    }
    return next;
  }, [posts, tags]);

  const filtered =
    activeTag === 'all' ? posts : posts.filter((post) => post.tags.includes(activeTag));

  return (
    <PageTransition>
      <SEO
        title="Journal"
        description="Baking notes, coffee stories and small bakery details from the Golden Crust kitchen."
      />

      <div className="jrn-page">
        <JournalHero total={posts.length} />

        <div className="jrn-body">
          <JournalFilters
            tags={tags}
            counts={counts}
            active={activeTag}
            onChange={setActiveTag}
          />

          <JournalStories
            posts={filtered}
            activeTag={activeTag}
            onReset={() => setActiveTag('all')}
          />

          <JournalCta />
        </div>
      </div>
    </PageTransition>
  );
}
