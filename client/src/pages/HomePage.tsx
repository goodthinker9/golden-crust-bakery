import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { lazySection } from '@/lib/lazySection';

// ── Above-the-fold — rendered synchronously on first paint ──
import HeroSection      from '@/components/home/HeroSection';
import TodayBakeSection from '@/components/home/TodayBakeSection';

// ── Below-fold sections — deferred until 400px before viewport ──

// ── Below-fold sections — deferred until 400px before viewport ──
// These use IntersectionObserver so their chunks don't download until
// the user is about to see them, cutting initial main-thread work in half.
const MorningTimelineSection = lazySection(
  () => import('@/components/home/MorningTimelineSection'),
  { minHeight: '100vh', rootMargin: '600px 0px' }
);
const MenuPreviewSection = lazySection(
  () => import('@/components/home/MenuPreviewSection'),
  { minHeight: '700px', rootMargin: '400px 0px' }
);
const CoffeeSection = lazySection(
  () => import('@/components/home/CoffeeSection'),
  { minHeight: '500px', rootMargin: '400px 0px' }
);
const CakesPreviewSection = lazySection(
  () => import('@/components/home/CakesPreviewSection'),
  { minHeight: '600px', rootMargin: '400px 0px' }
);
const StatsSection = lazySection(
  () => import('@/components/home/StatsSection'),
  { minHeight: '300px', rootMargin: '400px 0px' }
);
const LocationsSection = lazySection(
  () => import('@/components/home/LocationsSection'),
  { minHeight: '500px', rootMargin: '400px 0px' }
);
const ReviewsSection = lazySection(
  () => import('@/components/home/ReviewsSection'),
  { minHeight: '400px', rootMargin: '400px 0px' }
);
const PreorderSection = lazySection(
  () => import('@/components/home/PreorderSection'),
  { minHeight: '500px', rootMargin: '400px 0px' }
);
const JournalSection = lazySection(
  () => import('@/components/home/JournalSection'),
  { minHeight: '400px', rootMargin: '400px 0px' }
);
const FaqSection = lazySection(
  () => import('@/components/home/FaqSection'),
  { minHeight: '400px', rootMargin: '400px 0px' }
);

export default function HomePage() {
  return (
    <PageTransition>
      <SEO
        title="Golden Crust Bakery"
        description="Handcrafted bread, pastries and celebration cakes across three London bakeries. Open from 07:00 daily."
      />

      {/* ── Above fold — no Suspense boundary, renders synchronously ── */}
      <HeroSection />
      <TodayBakeSection />

      {/* ── Below fold — IO-gated; each section only fetches when near viewport ── */}
      <MorningTimelineSection />
      <MenuPreviewSection />
      <CoffeeSection />
      <CakesPreviewSection />
      <StatsSection />
      <LocationsSection />
      <ReviewsSection />
      <PreorderSection />
      <JournalSection />
      <FaqSection />
    </PageTransition>
  );
}
