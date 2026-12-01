import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Full-screen page loader displayed on first mount.
 * Shows a clock ticking from 05:00 to the current time, then fades out.
 */
export function PageLoader() {
  const [visible, setVisible] = useState(true);
  const [displayTime, setDisplayTime] = useState('05:00');

  useEffect(() => {
    const start = new Date();
    start.setHours(5, 0, 0, 0);

    const now = new Date();
    const targetH = now.getHours();
    const targetM = now.getMinutes();

    const totalMinutes = (targetH - 5) * 60 + targetM;
    if (totalMinutes <= 0) {
      setVisible(false);
      return;
    }

    // Tick through 60 frames across 1.4 s
    const steps = Math.min(totalMinutes, 60);
    const intervalMs = 1400 / steps;
    let step = 0;

    const interval = setInterval(() => {
      step++;
      const mins = Math.round((totalMinutes / steps) * step);
      const h = (Math.floor(mins / 60) + 5) % 24;
      const m = mins % 60;
      setDisplayTime(
        `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
      );
      if (step >= steps) clearInterval(interval);
    }, intervalMs);

    const hideTimer = setTimeout(() => setVisible(false), 2200);

    return () => {
      clearInterval(interval);
      clearTimeout(hideTimer);
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[999] flex flex-col items-center justify-center bg-brown-900"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.5, ease: 'easeInOut' } }}
        >
          <motion.p
            className="font-sans text-xs tracking-widest uppercase text-brown-400 mb-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.1 } }}
          >
            The bakery opens at
          </motion.p>
          <motion.span
            className="font-display text-7xl md:text-8xl text-cream-50 tabular-nums"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.2, duration: 0.4 } }}
            key={displayTime}
          >
            {displayTime}
          </motion.span>
          <motion.p
            className="font-sans text-sm text-brown-400 mt-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.4 } }}
          >
            Golden Crust Bakery
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
