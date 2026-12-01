import { SectionHeader } from '@/components/ui/SectionHeader';
import { PageTransition } from '@/components/layout/PageTransition';

export default function OrderPage() {
  return (
    <PageTransition>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <SectionHeader
          eyebrow="Preorder · Custom cakes · Catering"
          title="Place an order"
          className="mb-10"
        />
        <p className="text-text-muted text-sm">Order form — coming in Phase 2.</p>
      </div>
    </PageTransition>
  );
}
