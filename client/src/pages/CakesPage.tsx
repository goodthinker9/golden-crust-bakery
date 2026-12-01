import { SectionHeader } from '@/components/ui/SectionHeader';
import { PageTransition } from '@/components/layout/PageTransition';

export default function CakesPage() {
  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <SectionHeader
          eyebrow="Made to order"
          title="Celebration cakes"
          subtitle="Every cake is designed and baked to order. Minimum 48 hours' notice."
          className="mb-10"
        />
        <p className="text-text-muted text-sm">
          Cake catalogue and customisation form — coming in Phase 2.
        </p>
      </div>
    </PageTransition>
  );
}
