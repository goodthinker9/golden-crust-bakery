import { SectionHeader } from '@/components/ui/SectionHeader';
import { PageTransition } from '@/components/layout/PageTransition';

export default function MenuPage() {
  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <SectionHeader
          eyebrow="Everything we make"
          title="The menu"
          subtitle="Baked fresh each morning. Subject to availability."
          className="mb-10"
        />
        <p className="text-text-muted text-sm">
          Full product listing — coming in Phase 2 when the API is wired up.
        </p>
      </div>
    </PageTransition>
  );
}
