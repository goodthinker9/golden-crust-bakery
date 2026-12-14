/**
 * IntersectionObserver-gated React.lazy loader.
 *
 * Problem: React.lazy + Suspense fetches the chunk immediately when the
 * component enters the React tree, even if it's 3000px below the fold.
 * This means ALL sections load on first paint, flooding the network and
 * blocking the main thread.
 *
 * Solution: Don't render the Suspense boundary (and therefore don't trigger
 * the import()) until the placeholder div is within `rootMargin` of the
 * viewport. The placeholder is a plain div with the same min-height as the
 * section, so it holds layout space and prevents CLS.
 */
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  ComponentType,
  ReactNode,
} from 'react';

interface LazySection {
  /** Call once per section — returns a component that defers its chunk. */
  <T extends ComponentType<Record<string, never>>>(
    factory: () => Promise<{ default: T }>,
    opts?: {
      /** Minimum height of the placeholder (default 300px) */
      minHeight?: string;
      /** How far before the viewport edge to start loading (default '400px') */
      rootMargin?: string;
      /** Fallback skeleton shown while the chunk loads */
      fallback?: ReactNode;
    }
  ): () => ReactNode;
}

export const lazySection: LazySection = (factory, opts = {}) => {
  const { minHeight = '300px', rootMargin = '400px 0px', fallback } = opts;

  // Create the lazy component once — stable across re-renders
  const Lazy = lazy(factory);

  const defaultFallback = (
    <div
      style={{ minHeight }}
      className="bg-background"
      aria-hidden="true"
    />
  );

  return function LazySectionWrapper() {
    const sentinelRef = useRef<HTMLDivElement>(null);
    const [shouldRender, setShouldRender] = useState(false);

    useEffect(() => {
      if (shouldRender) return;

      const el = sentinelRef.current;
      if (!el) return;

      // If IO is not supported (old browser), just render immediately
      if (!('IntersectionObserver' in window)) {
        setShouldRender(true);
        return;
      }

      const io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setShouldRender(true);
            io.disconnect();
          }
        },
        { rootMargin }
      );

      io.observe(el);
      return () => io.disconnect();
    }, [shouldRender]);

    if (!shouldRender) {
      return (
        <div
          ref={sentinelRef}
          style={{ minHeight }}
          className="bg-background"
          aria-hidden="true"
        />
      );
    }

    return (
      <Suspense fallback={fallback ?? defaultFallback}>
        {/* @ts-expect-error — T has no props */}
        <Lazy />
      </Suspense>
    );
  };
};
