import { useParams } from 'react-router-dom';
import { PageTransition } from '@/components/layout/PageTransition';

export default function MenuItemPage() {
  const { slug } = useParams();
  return (
    <PageTransition>
      <div className="max-w-4xl mx-auto px-4 py-16">
        <p className="text-text-muted text-sm">Product: {slug} — detail page coming in Phase 2.</p>
      </div>
    </PageTransition>
  );
}
