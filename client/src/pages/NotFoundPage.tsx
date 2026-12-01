import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { PageTransition } from '@/components/layout/PageTransition';

export default function NotFoundPage() {
  return (
    <PageTransition>
      <div className="min-h-[80dvh] flex flex-col items-center justify-center px-4 text-center gap-6">
        <p className="font-sans text-xs tracking-widest uppercase text-text-muted">404</p>
        <h1 className="font-display text-5xl text-text-primary">Page not found</h1>
        <p className="text-text-secondary max-w-sm text-balance">
          Looks like this page went the way of yesterday's croissants.
        </p>
        <Link to="/">
          <Button variant="outline" size="lg">Back to the bakery</Button>
        </Link>
      </div>
    </PageTransition>
  );
}
