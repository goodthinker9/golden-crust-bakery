import { Outlet, useLocation } from 'react-router-dom';
import { useEffect, lazy, Suspense } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { destroyLenis, initLenis } from '@/lib/lenis';
import { clsx } from 'clsx';

/**
 * AnimatedOutlet is lazy — framer-motion stays out of the initial bundle.
 * While it loads the page renders via the plain <Outlet> fallback below,
 * so there is NO invisible wrapper blocking first paint.
 */
const AnimatedOutlet = lazy(() =>
  import('./AnimatedOutlet').then((m) => ({ default: m.AnimatedOutlet }))
);

/** Minimal non-animated fallback used only on the first hydration frame */
function PlainOutlet() {
  return <Outlet />;
}

export function AppLayout() {
  const location = useLocation();

  useEffect(() => {
    const frameId = requestAnimationFrame(() => initLenis());
    return () => {
      cancelAnimationFrame(frameId);
      destroyLenis();
    };
  }, []);

  return (
    <div className="flex flex-col min-h-dvh">
      <Navbar />
      <main
        className={clsx(
          'flex-1 min-h-[100svh]',
          location.pathname === '/' || location.pathname === '/coffee'
            ? 'pt-0'
            : 'pt-20'
        )}
      >
        {/*
          Suspense with a plain <Outlet> fallback:
          - First render: framer-motion hasn't loaded yet → PlainOutlet
            renders the page content with no animations. LCP is unblocked.
          - After framer-motion loads (usually <300ms): AnimatedOutlet takes
            over and future navigations use page transitions.
        */}
        <Suspense fallback={<PlainOutlet />}>
          <AnimatedOutlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
