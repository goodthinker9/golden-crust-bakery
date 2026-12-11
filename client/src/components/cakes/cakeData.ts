import type { Product, CakeOptions } from '@/types/api';

/**
 * Cake photographs are cut-outs: transparent WebP files that float on the
 * cream page with no card, border or background of their own.
 */
const CUTOUTS = {
  strawberry: '/images/cakes/cake-strawberry-layer.webp',
  chocolate: '/images/cakes/cake-chocolate-drip.webp',
  caramel: '/images/cakes/cake-caramel-drip.webp',
  lemonLayer: '/images/cakes/cake-lemon-elderflower.webp',
  lemonTart: '/images/cakes/cake-lemon-meringue.webp',
  princess: '/images/cakes/cake-pistachio-princess.webp',
} as const;

const ORDER: string[] = [
  CUTOUTS.strawberry,
  CUTOUTS.caramel,
  CUTOUTS.chocolate,
  CUTOUTS.lemonLayer,
];

export const HERO_CAKE_IMAGE = CUTOUTS.chocolate;
export const FAQ_CAKE_IMAGE = CUTOUTS.strawberry;
export const FAQ_PASTRY_IMAGE = '/images/hero-croissant.webp';

/** Pick the cut-out that matches a cake, with a stable fallback by position. */
export function cakeCutout(slug: string, index = 0): string {
  const s = slug.toLowerCase();
  if (s.includes('caramel')) return CUTOUTS.caramel;
  if (s.includes('victoria') || s.includes('strawberry') || s.includes('sponge')) return CUTOUTS.strawberry;
  if (s.includes('lemon')) return CUTOUTS.lemonLayer;
  if (s.includes('princess') || s.includes('pistachio')) return CUTOUTS.princess;
  if (s.includes('chocolate') || s.includes('vegan')) return CUTOUTS.chocolate;
  return ORDER[index % ORDER.length];
}

/** "Victoria Sponge Celebration Cake" → "Victoria sponge" */
export function shortCakeName(name: string): string {
  return name
    .replace(/ Celebration Cake$/i, '')
    .replace(/ Layer Cake$/i, '')
    .replace(/ Cake$/i, '')
    .replace(/^Vegan /i, '')
    .trim();
}

const SIZES = [
  { label: '6" (8 portions)', price_addition: 0 },
  { label: '8" (12 portions)', price_addition: 18 },
  { label: '10" (20 portions)', price_addition: 38 },
];

function options(sizes = SIZES, flavours: string[], lead: number): CakeOptions {
  return {
    id: 'demo',
    product_id: 'demo',
    sizes,
    flavours: flavours.map((label) => ({ label, available: true })),
    lead_time_hours: lead,
  };
}

const now = new Date().toISOString();

function demoCake(
  id: string,
  name: string,
  slug: string,
  description: string,
  price: number,
  image: string,
  cakeOptions: CakeOptions,
  isVegan = false
): Product {
  return {
    id,
    category_id: 'cakes',
    name,
    slug,
    description,
    price,
    image_url: image,
    allergens: ['gluten', 'dairy', 'eggs'],
    tags: ['celebration'],
    is_vegan: isVegan,
    is_active: true,
    created_at: now,
    updated_at: now,
    cake_options: cakeOptions,
  };
}

/**
 * Shown when the API has no cakes yet (for example a fresh local checkout),
 * so the page always demonstrates the real layout and interactions.
 */
export const DEMO_CAKES: Product[] = [
  demoCake(
    'demo-victoria',
    'Victoria Sponge',
    'victoria-sponge-celebration',
    'Vanilla sponge, strawberry jam and vanilla cream, finished with fresh strawberries.',
    52,
    CUTOUTS.strawberry,
    options(SIZES, ['Vanilla', 'Lemon', 'Raspberry'], 48)
  ),
  demoCake(
    'demo-caramel',
    'Salted Caramel Drip',
    'salted-caramel-drip',
    'Four layers of caramel sponge, salted caramel buttercream and a glossy drip.',
    68,
    CUTOUTS.caramel,
    options(
      [
        { label: '6" (8 portions)', price_addition: 0 },
        { label: '8" (12 portions)', price_addition: 20 },
        { label: '10" (20 portions)', price_addition: 42 },
      ],
      ['Salted caramel', 'Chocolate'],
      72
    )
  ),
  demoCake(
    'demo-vegan-chocolate',
    'Vegan Chocolate Fudge',
    'vegan-chocolate-fudge',
    'Dark chocolate sponge, ganache and candied hazelnuts. Plant-based throughout.',
    58,
    CUTOUTS.chocolate,
    options(SIZES, ['Chocolate', 'Hazelnut'], 48),
    true
  ),
  demoCake(
    'demo-lemon-elderflower',
    'Lemon & Elderflower',
    'lemon-elderflower',
    'Lemon sponge, elderflower cream and lemon curd, with edible flowers.',
    62,
    CUTOUTS.lemonLayer,
    options(SIZES, ['Lemon', 'Elderflower'], 48)
  ),
];
