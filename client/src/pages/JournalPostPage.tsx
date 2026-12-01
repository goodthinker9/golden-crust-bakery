import { useParams } from 'react-router-dom';
import { PageTransition } from '@/components/layout/PageTransition';

export default function JournalPostPage() {
  const { slug } = useParams();
  return (
    <PageTransition>
      <div className="max-w-2xl mx-auto px-4 py-16">
        <p className="text-text-muted text-sm">Post: {slug} — full article coming in Phase 2.</p>
      </div>
    </PageTransition>
  );
}
