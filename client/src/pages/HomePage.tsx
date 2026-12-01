import { lazy, Suspense } from 'react';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';

// Lazy-load heavy sections
const HeroSection          = lazy(() => import('@/components/home/HeroSection'));
const TodayBakeSection     = lazy(() => import('@/components/home/TodayBakeSection'));
const MorningTimelineSection = lazy(() => import('@/components/home/MorningTimelineSection'));
const MenuPreviewSection   = lazy(() => import('@/components/home/MenuPreviewSection'));
const CoffeeSection        = lazy(() => import('@/components/home/CoffeeSection'));
const CakesPreviewSection  = lazy(() => import('@/components/home/CakesPreviewSection'));
const StatsSection         = lazy(() => import('@/components/home/StatsSection'));
const LocationsSection     = lazy(() => import('@/components/home/LocationsSection'));
const ReviewsSection       = lazy(() => import('@/components/home/ReviewsSection'));
const PreorderSection      = lazy(() => import('@/components/home/PreorderSection'));
const JournalSection       = lazy(() => import('@/components/home/JournalSection'));
const FaqSection           = lazy(() => import('@/components/home/FaqSection'));

function SectionFallback() {
  return <div className="min-h-[300px] bg-background animate-pulse" aria-hidden />;
}

export default function HomePage() {
  return (
    <PageTransition>
      <SEO title="Golden Crust Bakery" description="Handcrafted bread, pastries and celebration cakes across three London bakeries. Open from 07:00 daily." />

      <Suspense fallback={<SectionFallback />}><HeroSection /></Suspense>
      <Suspense fallback={<SectionFallback />}><TodayBakeSection /></Suspense>
      <Suspense fallback={<SectionFallback />}><MorningTimelineSection /></Suspense>
      <Suspense fallback={<SectionFallback />}><MenuPreviewSection /></Suspense>
      <Suspense fallback={<SectionFallback />}><CoffeeSection /></Suspense>
      <Suspense fallback={<SectionFallback />}><CakesPreviewSection /></Suspense>
      <Suspense fallback={<SectionFallback />}><StatsSection /></Suspense>
      <Suspense fallback={<SectionFallback />}><LocationsSection /></Suspense>
      <Suspense fallback={<SectionFallback />}><ReviewsSection /></Suspense>
      <Suspense fallback={<SectionFallback />}><PreorderSection /></Suspense>
      <Suspense fallback={<SectionFallback />}><JournalSection /></Suspense>
      <Suspense fallback={<SectionFallback />}><FaqSection /></Suspense>
    </PageTransition>
  );
}
