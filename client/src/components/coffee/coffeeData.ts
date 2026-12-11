import type { Product } from '@/types/api';

export type Roast = 'medium' | 'dark' | 'decaf';
export type Weight = '250g' | '1kg';

export interface BeanBag {
  slug: string;
  name: string;
  roast: Roast;
  origin: string;
  notes: string[];
  image: string;
  photo: string;
  price: Record<Weight, number>;
}

export const BEANS: BeanBag[] = [
  {
    slug: 'counter-espresso',
    name: 'Counter Espresso',
    roast: 'dark',
    origin: 'Brazil & Colombia · Natural + washed',
    notes: ['Cocoa', 'Hazelnut', 'Brown sugar'],
    image: '/images/coffee/bag-counter-espresso.webp',
    photo: '/images/coffee/label-espresso.webp',
    price: { '250g': 14, '1kg': 39 },
  },
  {
    slug: 'first-filter',
    name: 'First Filter',
    roast: 'medium',
    origin: 'Kenya, Nyeri · Washed',
    notes: ['Blackcurrant', 'Orange', 'Honey'],
    image: '/images/coffee/bag-first-filter.webp',
    photo: '/images/coffee/label-filter.webp',
    price: { '250g': 13.5, '1kg': 38 },
  },
  {
    slug: 'sunday-filter',
    name: 'Sunday Filter',
    roast: 'medium',
    origin: 'Colombia, Huila · Washed',
    notes: ['Caramel', 'Red apple', 'Almond'],
    image: '/images/coffee/bag-sunday-filter.webp',
    photo: '/images/coffee/label-beans.webp',
    price: { '250g': 13, '1kg': 36.5 },
  },
  {
    slug: 'half-decaf',
    name: 'Half Decaf',
    roast: 'decaf',
    origin: 'Peru, Cajamarca · Sugarcane decaf',
    notes: ['Cocoa', 'Toffee', 'Fig'],
    image: '/images/coffee/bag-half-decaf.webp',
    photo: '/images/coffee/label-cup.webp',
    price: { '250g': 12.5, '1kg': 35 },
  },
];

export const ROAST_FILTERS = ['all', 'medium', 'dark', 'decaf'] as const;
export type RoastFilter = (typeof ROAST_FILTERS)[number];

export const ROAST_LABELS: Record<RoastFilter, string> = {
  all: 'All',
  medium: 'Medium',
  dark: 'Dark',
  decaf: 'Decaf',
};

export const WEIGHTS: Weight[] = ['250g', '1kg'];

export const GRINDS = ['whole', 'espresso', 'filter'] as const;
export type Grind = (typeof GRINDS)[number];

export const GRIND_LABELS: Record<Grind, string> = {
  whole: 'Whole bean',
  espresso: 'Ground · espresso',
  filter: 'Ground · filter',
};

export const ROAST_WORDS: Record<Roast, string> = {
  medium: 'Medium',
  dark: 'Dark',
  decaf: 'Decaf',
};

/** Roast scale shown on the bag label: word and bar fill (0–1). */
export const ROAST_LEVELS: Record<Roast, { word: string; fill: number }> = {
  medium: { word: 'Medium', fill: 0.55 },
  dark: { word: 'Dark', fill: 0.86 },
  decaf: { word: 'Medium', fill: 0.42 },
};

/** Dot colour per tasting note position, as on the printed label. */
export const NOTE_DOTS = ['#B8A16B', '#D9A441', '#C0762F'] as const;

/** Tasting notes for a café drink, keyed by slug. */
export function drinkNotes(slug: string, tags: string[] = []): string[] {
  const map: Record<string, string[]> = {
    'flat-white': ['Chocolate', 'Hazelnut', 'Caramel'],
    'oat-latte': ['Oat', 'Vanilla', 'Cocoa'],
    'filter-coffee': ['Blackcurrant', 'Orange', 'Honey'],
    'matcha-latte': ['Matcha', 'Grass', 'Cream'],
  };
  if (map[slug]) return map[slug];
  const clean = tags.filter((t) => !['coffee', 'vegan', 'morning', 'seasonal'].includes(t));
  return clean.length > 0 ? clean.slice(0, 3) : ['Cocoa', 'Caramel', 'Nuts'];
}

const now = new Date().toISOString();

function demoDrink(id: string, name: string, slug: string, price: number, tags: string[], vegan = false): Product {
  return {
    id,
    category_id: 'coffee',
    name,
    slug,
    description: null,
    price,
    image_url: null,
    allergens: [],
    tags: ['coffee', ...tags],
    is_vegan: vegan,
    is_active: true,
    created_at: now,
    updated_at: now,
  };
}

/** Shown when the API returns no drinks, so the bar section is never empty. */
export const DEMO_DRINKS: Product[] = [
  demoDrink('demo-flat-white', 'Flat White', 'flat-white', 3.5, ['morning']),
  demoDrink('demo-filter', 'Seasonal Filter', 'filter-coffee', 3, ['morning'], true),
  demoDrink('demo-oat', 'Oat Latte', 'oat-latte', 4, ['vegan', 'morning'], true),
  demoDrink('demo-matcha', 'Matcha Latte', 'matcha-latte', 4.5, ['vegan', 'seasonal'], true),
];

/** Roast strength from 1 (light, grassy) to 5 (dark, bitter). */
export function roastStrength(slug: string): number {
  if (slug.includes('filter')) return 2;
  if (slug.includes('matcha')) return 1;
  if (slug.includes('oat')) return 3;
  if (slug.includes('flat-white') || slug.includes('espresso')) return 4;
  return 3;
}
