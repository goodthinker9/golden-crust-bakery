import { useState, useEffect } from 'react';
import { m, AnimatePresence } from 'framer-motion';

const SESSION_KEY = 'gcb-loader-shown';

export function PageLoader() {
  const [visible, setVisible] = useState(() => {
    // Only show once per browser session
    if (typeof sessionStorage !== 'undefined') {
      return !sessionStorage.getItem(SESSION_KEY);
    }
    return false;
  });
  const [displayTime] = useState(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });

  function dismiss() {
    sessionStorage.setItem(SESSION_KEY, '1');
    setVisible(false);
  }

  useEffect(() => {
    if (!visible) return;

    const autoHide = setTimeout(dismiss, 400);

    return () => {
      clearTimeout(autoHide);
    };
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <m.div
          className="fixed inset-0 z-[999] flex flex-col items-center justify-center bg-brown-900 cursor-pointer"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: 'easeInOut' } }}
          onClick={dismiss}
          role="dialog"
          aria-label="Page loading — click to skip"
        >
          <m.p
            className="font-sans text-xs tracking-widest uppercase text-brown-400 mb-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.05 } }}
          >
            In the oven
          </m.p>
          <m.span
            className="font-display text-7xl md:text-8xl text-cream-50 tabular-nums"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.05, duration: 0.3 } }}
            key={displayTime}
          >
            {displayTime}
          </m.span>
          <m.p
            className="font-sans text-sm text-brown-400 mt-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.1 } }}
          >
            Golden Crust Bakery
          </m.p>

          {/* "ding" — the oven-timer payoff, fades in as the clock lands */}
          <m.p
            className="font-display italic text-gold-300 text-2xl mt-3"
            initial={{ opacity: 0, scale: 0.7, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ delay: 0.15, duration: 0.25, ease: [0.19, 1, 0.22, 1] }}
          >
            ding
          </m.p>

          <m.button
            className="mt-6 text-xs text-brown-500 hover:text-brown-300 transition-colors"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.2 } }}
            onClick={(e) => { e.stopPropagation(); dismiss(); }}
          >
            Skip
          </m.button>
        </m.div>
      )}
    </AnimatePresence>
  );
}
