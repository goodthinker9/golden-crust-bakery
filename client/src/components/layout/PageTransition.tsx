import { createContext, ReactNode, useContext } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { pageVariants } from '@/lib/animations';

const PageTransitionContext = createContext(false);

export function PageTransition({ children }: { children: ReactNode }) {
  const isNested = useContext(PageTransitionContext);
  const prefersReducedMotion = useReducedMotion();

  if (isNested) return <>{children}</>;

  return (
    <PageTransitionContext.Provider value={true}>
      <motion.div
        variants={pageVariants}
        initial={prefersReducedMotion ? false : 'initial'}
        animate="animate"
        exit={prefersReducedMotion ? undefined : 'exit'}
      >
        {children}
      </motion.div>
    </PageTransitionContext.Provider>
  );
}
