import { PageTransition } from '@/components/layout/PageTransition';

export default function AdminDashboard() {
  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <h1 className="font-display text-3xl text-text-primary mb-4">Admin dashboard</h1>
        <p className="text-text-muted text-sm">
          Branch management, inventory, and order overview — coming in Phase 2.
        </p>
      </div>
    </PageTransition>
  );
}
