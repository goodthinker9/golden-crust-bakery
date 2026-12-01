import { SectionHeader } from '@/components/ui/SectionHeader';
import { PageTransition } from '@/components/layout/PageTransition';

export default function AboutPage() {
  return (
    <PageTransition>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <SectionHeader
          eyebrow="Our story"
          title="About Golden Crust"
          className="mb-10"
        />
        <p className="text-text-secondary leading-relaxed">
          Golden Crust began in 2015 as a single counter in Marylebone. We built the
          menu around one principle: use the best ingredients, give them enough time,
          and get out of the way. Today we bake from three London kitchens, but the
          principle hasn't changed.
        </p>
      </div>
    </PageTransition>
  );
}
