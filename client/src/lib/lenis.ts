import type Lenis from 'lenis';

let lenisInstance: Lenis | null = null;
let rafId = 0;
let generation = 0;

export function initLenis(): void {
  // Re-use the running instance (React 18 StrictMode mounts effects twice).
  if (lenisInstance) return;

  const currentGeneration = ++generation;
  void import('lenis')
    .then(({ default: LenisConstructor }) => {
      if (currentGeneration !== generation || lenisInstance) return;

      const lenis = new LenisConstructor({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        smoothWheel: true,
      });
      lenisInstance = lenis;

      function raf(time: number) {
        if (lenisInstance !== lenis) return;
        lenis.raf(time);
        rafId = requestAnimationFrame(raf);
      }
      rafId = requestAnimationFrame(raf);
    })
    .catch((error: unknown) => {
      if (currentGeneration === generation) {
        console.error('Could not load Lenis smooth scrolling', error);
      }
    });
}

export function getLenis(): Lenis | null {
  return lenisInstance;
}

export function destroyLenis() {
  generation += 1;
  cancelAnimationFrame(rafId);
  rafId = 0;
  lenisInstance?.destroy();
  lenisInstance = null;
}
