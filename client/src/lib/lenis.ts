import Lenis from 'lenis';

let lenisInstance: Lenis | null = null;
let rafId = 0;

export function initLenis(): Lenis {
  // Re-use the running instance (React 18 StrictMode mounts effects twice).
  if (lenisInstance) return lenisInstance;

  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    smoothWheel: true,
  });
  lenisInstance = lenis;

  function raf(time: number) {
    lenis.raf(time);
    rafId = requestAnimationFrame(raf);
  }
  rafId = requestAnimationFrame(raf);

  return lenis;
}

export function getLenis(): Lenis | null {
  return lenisInstance;
}

export function destroyLenis() {
  cancelAnimationFrame(rafId);
  rafId = 0;
  lenisInstance?.destroy();
  lenisInstance = null;
}
