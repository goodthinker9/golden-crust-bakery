import { useParams } from 'react-router-dom';
import { PageTransition } from '@/components/layout/PageTransition';

export default function LocationItemPage() {
  const { slug } = useParams();
  return (
    <PageTransition>
      <div className="max-w-4xl mx-auto px-4 py-16">
        <p className="text-text-muted text-sm">Branch: {slug} — detail coming in Phase 2.</p>
      </div>
    </PageTransition>
  );
}
