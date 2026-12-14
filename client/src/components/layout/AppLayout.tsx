import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useEffect } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { PageTransition } from './PageTransition';
import { destroyLenis, initLenis } from '@/lib/lenis';
import { useTextReveal } from '@/hooks/useTextReveal';
import { clsx } from 'clsx';

export function AppLayout() {
  const location = useLocation();

  useTextReveal(location.pathname);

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
          // Reserve the first screen while the route chunk loads, so the footer
          // is never pushed down after paint (that jump counts as layout shift).
          'flex-1 min-h-[100svh]',
          // The home and coffee heroes paint behind the fixed navigation.
          location.pathname === '/' || location.pathname === '/coffee' ? 'pt-0' : 'pt-20'
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <PageTransition key={location.pathname}>
            <Outlet />
          </PageTransition>
        </AnimatePresence>
      </main>
      <Footer />
    </div>
  );
}
