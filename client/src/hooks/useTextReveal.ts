import { useEffect } from 'react';

/**
 * Reveals page text as it scrolls into view.
 *
 * Adds `.text-reveal` to text nodes inside the given scopes, then
 * `.is-revealed` once they enter the viewport. Text that already animates
 * itself (inline opacity/transform from Framer Motion) is left alone.
 */
const TEXT_SELECTOR = [
  'h1',
  'h2',
  'h3',
  'h4',
  'p',
  'blockquote',
  'figcaption',
  '.section-eyebrow',
  '.section-title',
  '.today-bake__product-name',
  '.location-card__select',
  '.review-note__body',
].join(',');

const SCOPE_SELECTOR = 'main, footer';

export function useTextReveal(deps: string | number = '') {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const scopes = Array.from(document.querySelectorAll<HTMLElement>(SCOPE_SELECTOR));
    if (scopes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.06 },
    );

    const prepare = (element: Element) => {
      if (!(element instanceof HTMLElement)) return;
      if (element.dataset.revealReady === 'true') return;
      // Skip text that already animates itself.
      if (element.style.transform || element.style.opacity) return;
      // Skip text inside hidden or collapsed areas.
      if (element.closest('[hidden], [aria-hidden="true"]')) return;

      element.dataset.revealReady = 'true';
      element.classList.add('text-reveal');
      observer.observe(element);
    };

    const scan = () => {
      for (const scope of scopes) {
        scope.querySelectorAll(TEXT_SELECTOR).forEach(prepare);
      }
    };

    scan();

    // Content arrives after data loads, so watch for new text.
    const mutation = new MutationObserver((records) => {
      const hasNewNodes = records.some((record) => record.addedNodes.length > 0);
      if (hasNewNodes) requestAnimationFrame(scan);
    });
    for (const scope of scopes) {
      mutation.observe(scope, { childList: true, subtree: true });
    }

    return () => {
      observer.disconnect();
      mutation.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deps]);
}
