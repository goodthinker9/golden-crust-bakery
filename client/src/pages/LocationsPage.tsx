import { SectionHeader } from '@/components/ui/SectionHeader';
import { PageTransition } from '@/components/layout/PageTransition';

export default function LocationsPage() {
  return (
    <PageTransition>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <SectionHeader
          eyebrow="Three London branches"
          title="Find us"
          subtitle="Marylebone, Shoreditch, and Notting Hill."
          className="mb-10"
        />
        <p className="text-text-muted text-sm">Branch cards with maps — coming in Phase 2.</p>
      </div>
    </PageTransition>
  );
}
