import { createContext, ReactNode, useContext } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const PageTransitionContext = createContext(false);

/**
 * Wraps each page with a subtle slide-up reveal.
 *
 * CRITICAL: opacity is never set to 0 on initial mount.
 * Only translateY animates, so the LCP element paints immediately.
 * Setting initial opacity:0 on the page wrapper hides ALL content
 * until Framer Motion executes, turning a fast FCP into a slow LCP.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const isNested = useContext(PageTransitionContext);
  const reduced  = useReducedMotion();

  if (isNested) return <>{children}</>;

  return (
    <PageTransitionContext.Provider value={true}>
      <motion.div
        /* opacity: 1 always — only y animates */
        initial={{ opacity: 1, y: reduced ? 0 : 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduced ? undefined : { opacity: 1, y: -6 }}
        transition={{ duration: 0.35, ease: [0.19, 1, 0.22, 1] }}
      >
        {children}
      </motion.div>
    </PageTransitionContext.Provider>
  );
}
