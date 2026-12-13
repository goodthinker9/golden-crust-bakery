// Cut-out photos from pngimg.com (transparent PNG), saved once as small
// local WebP files in /images/bake. Live stock photos are ordinary
// pictures with a background, so the shelf and the plate show a cut-out
// instead: the food floats on the page or rests on the plate.
export const CUTOUT_BY_SLUG: Record<string, string> = {
  'country-sourdough': '/images/bake/sourdough.webp',
  'seeded-rye': '/images/bake/rye.webp',
  'focaccia-rosmarino': '/images/bake/focaccia.webp',
  'butter-croissant': '/images/bake/croissant.webp',
  'pain-au-chocolat': '/images/bake/chocolate.webp',
  'almond-croissant': '/images/bake/almond.webp',
  'choc-chip-cookie': '/images/bake/cookie.webp',
  'cardamom-morning-bun': '/images/bake/bun.webp',
  'lemon-elderflower': '/images/bake/tart.webp',
  'victoria-sponge-celebration': '/images/bake/cake.webp',
};

export const CUTOUT_ORDER = [
  '/images/bake/sourdough.webp',
  '/images/bake/croissant.webp',
  '/images/bake/bun.webp',
  '/images/bake/cookie.webp',
  '/images/bake/tart.webp',
  '/images/bake/cake.webp',
  '/images/bake/rye.webp',
  '/images/bake/focaccia.webp',
  '/images/bake/chocolate.webp',
  '/images/bake/almond.webp',
];

/** Cut-out photo for a product: matched by slug, else by position. */
export function cutoutForSlug(slug: string | undefined, index = 0): string {
  if (slug && CUTOUT_BY_SLUG[slug]) return CUTOUT_BY_SLUG[slug];
  return CUTOUT_ORDER[index % CUTOUT_ORDER.length]!;
}

/** Order position: bread and pastries first, the desserts last. */
export function cutoutRankForSlug(slug: string | undefined): number {
  const path = slug ? CUTOUT_BY_SLUG[slug] : undefined;
  const rank = path ? CUTOUT_ORDER.indexOf(path) : -1;
  return rank === -1 ? CUTOUT_ORDER.length : rank;
}
