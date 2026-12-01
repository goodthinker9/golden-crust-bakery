import { SectionHeader } from '@/components/ui/SectionHeader';
import { PageTransition } from '@/components/layout/PageTransition';

export default function ContactPage() {
  return (
    <PageTransition>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <SectionHeader
          eyebrow="Get in touch"
          title="Contact us"
          className="mb-10"
        />
        <p className="text-text-muted text-sm">Contact form — coming in Phase 2.</p>
      </div>
    </PageTransition>
  );
}
