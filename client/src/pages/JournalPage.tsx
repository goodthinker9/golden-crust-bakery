import { SectionHeader } from '@/components/ui/SectionHeader';
import { PageTransition } from '@/components/layout/PageTransition';

export default function JournalPage() {
  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <SectionHeader
          eyebrow="From the kitchen"
          title="The journal"
          subtitle="Baking guides, coffee stories and behind-the-scenes dispatches."
          className="mb-10"
        />
        <p className="text-text-muted text-sm">Journal post grid — coming in Phase 2.</p>
      </div>
    </PageTransition>
  );
}
