import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { pageVariants } from '@/lib/animations';

export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {children}
    </motion.div>
  );
}
