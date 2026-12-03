import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const SESSION_KEY = 'gcb-loader-shown';

export function PageLoader() {
  const [visible, setVisible] = useState(() => {
    // Only show once per browser session
    if (typeof sessionStorage !== 'undefined') {
      return !sessionStorage.getItem(SESSION_KEY);
    }
    return false;
  });
  const [displayTime, setDisplayTime] = useState('04:00');

  function dismiss() {
    sessionStorage.setItem(SESSION_KEY, '1');
    setVisible(false);
  }

  useEffect(() => {
    if (!visible) return;

    // Animate clock from 04:00 → current time
    const targetH = new Date().getHours();
    const targetM = new Date().getMinutes();
    const totalMins = (targetH - 4) * 60 + targetM;
    const steps = Math.min(Math.max(totalMins, 1), 80);
    const intervalMs = 1600 / steps;
    let step = 0;

    const interval = setInterval(() => {
      step++;
      const mins = Math.round((totalMins / steps) * step);
      const h = (Math.floor(mins / 60) + 4) % 24;
      const m = mins % 60;
      setDisplayTime(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
      if (step >= steps) clearInterval(interval);
    }, intervalMs);

    const autoHide = setTimeout(dismiss, 2600);

    return () => {
      clearInterval(interval);
      clearTimeout(autoHide);
    };
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[999] flex flex-col items-center justify-center bg-brown-900 cursor-pointer"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.6, ease: 'easeInOut' } }}
          onClick={dismiss}
          role="dialog"
          aria-label="Page loading — click to skip"
        >
          <motion.p
            className="font-sans text-xs tracking-widest uppercase text-brown-400 mb-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.1 } }}
          >
            In the oven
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
            className="font-sans text-sm text-brown-400 mt-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.5 } }}
          >
            Golden Crust Bakery
          </motion.p>

          {/* "ding" — the oven-timer payoff, fades in as the clock lands */}
          <motion.p
            className="font-display italic text-gold-300 text-2xl mt-3"
            initial={{ opacity: 0, scale: 0.7, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ delay: 2.1, duration: 0.35, ease: [0.19, 1, 0.22, 1] }}
          >
            ding
          </motion.p>

          <motion.button
            className="mt-6 text-xs text-brown-500 hover:text-brown-300 transition-colors"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 1 } }}
            onClick={(e) => { e.stopPropagation(); dismiss(); }}
          >
            Skip
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
