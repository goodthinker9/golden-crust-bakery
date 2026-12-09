import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useEffect } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { PageTransition } from './PageTransition';
import { destroyLenis, initLenis } from '@/lib/lenis';
import { clsx } from 'clsx';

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
      <main className={clsx('flex-1', location.pathname === '/' ? 'pt-0' : 'pt-20')}>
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
