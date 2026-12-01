import { SectionHeader } from '@/components/ui/SectionHeader';
import { PageTransition } from '@/components/layout/PageTransition';

export default function CoffeePage() {
  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <SectionHeader
          eyebrow="Single-origin espresso"
          title="Coffee & drinks"
          subtitle="Rotating single-origin roasts. Available at all three branches."
          className="mb-10"
        />
        <p className="text-text-muted text-sm">Coffee menu — coming in Phase 2.</p>
      </div>
    </PageTransition>
  );
}
