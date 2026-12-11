import type { Branch } from '@/types/api';

const now = new Date().toISOString();

/**
 * Shown when the API returns no shops, so the page keeps its full layout.
 * Addresses and hours match the demo seed.
 */
export const DEMO_BRANCHES: Branch[] = [
  {
    id: 'demo-marylebone',
    name: 'Golden Crust – Marylebone',
    slug: 'marylebone',
    address: '42 Chiltern Street, Marylebone, London W1U 7QJ',
    phone: '+44 20 7123 4567',
    opens_at: '07:00',
    closes_at: '18:00',
    features: ['Main bakehouse', 'Cake counter', 'Seats 14'],
    image_url: '/images/locations/loc-marylebone.webp',
    is_active: true,
    created_at: now,
    updated_at: now,
  },
  {
    id: 'demo-shoreditch',
    name: 'Golden Crust – Shoreditch',
    slug: 'shoreditch',
    address: '78 Redchurch Street, Shoreditch, London E2 7DP',
    phone: '+44 20 7234 5678',
    opens_at: '08:00',
    closes_at: '17:00',
    features: ['Counter shop', 'Takeaway only', 'Coffee bar'],
    image_url: '/images/locations/loc-shoreditch.webp',
    is_active: true,
    created_at: now,
    updated_at: now,
  },
  {
    id: 'demo-notting-hill',
    name: 'Golden Crust – Notting Hill',
    slug: 'notting-hill',
    address: '15 Portobello Road, Notting Hill, London W11 2DY',
    phone: '+44 20 7345 6789',
    opens_at: '07:30',
    closes_at: '18:30',
    features: ['Market side', 'Cake by the slice', 'Seats 8'],
    image_url: '/images/locations/loc-notting-hill.webp',
    is_active: true,
    created_at: now,
    updated_at: now,
  },
];

interface ShopDetail {
  blurb: string;
  note: string;
}

const DETAILS: Record<string, ShopDetail> = {
  marylebone: {
    blurb: 'The first shop and the bakehouse. Everything is mixed, proved and baked here.',
    note: 'Main bakehouse · cake counter · 14 seats',
  },
  shoreditch: {
    blurb: 'A counter shop for the walk to work. Open early, sold out by noon.',
    note: 'Counter · takeaway only · coffee bar',
  },
  'notting-hill': {
    blurb: 'Small and slow, next to the market hall. Cakes sold by the slice.',
    note: 'Cake counter · market side · 8 seats',
  },
};

const FALLBACK_DETAIL: ShopDetail = {
  blurb: 'A neighbourhood shop with the same bake as the rest.',
  note: 'Counter · coffee · seats',
};

export function shopName(branch: Branch): string {
  return branch.name.replace('Golden Crust – ', '').replace('Golden Crust - ', '');
}

export function shopDetail(branch: Branch): ShopDetail {
  return DETAILS[branch.slug] ?? FALLBACK_DETAIL;
}

const FALLBACK_PHOTO: Record<string, string> = {
  marylebone: '/images/locations/loc-marylebone.webp',
  shoreditch: '/images/locations/loc-shoreditch.webp',
  'notting-hill': '/images/locations/loc-notting-hill.webp',
};

export function shopPhoto(branch: Branch): string {
  return branch.image_url ?? FALLBACK_PHOTO[branch.slug] ?? FALLBACK_PHOTO.marylebone;
}

export const PIN_POSITIONS = [
  { x: 20, y: 52 },
  { x: 52, y: 24 },
  { x: 79, y: 56 },
  { x: 40, y: 74 },
];

export const WEEK_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

/** 0 = Monday … 6 = Sunday, in London time. */
export function londonWeekdayIndex(date = new Date()): number {
  const short = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London',
    weekday: 'short',
  }).format(date);
  const order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const index = order.indexOf(short);
  return index === -1 ? 0 : index;
}

export interface CounterNote {
  id: string;
  quote: string;
  author: string;
  shop: string;
  rating: number;
  product: string;
  image: string;
  rotate: number;
  offset: number;
}

export const COUNTER_NOTES: CounterNote[] = [
  {
    id: 'note-lemon',
    quote: 'The lemon meringue tart made my sister cry at her birthday. Good crying.',
    author: 'Aisha M.',
    shop: 'Marylebone',
    rating: 5,
    product: 'Lemon meringue tart',
    image: '/images/cakes/cake-lemon-meringue.webp',
    rotate: -4.5,
    offset: 4.4,
  },
  {
    id: 'note-pistachio',
    quote: 'Ordered the pistachio cake for a leaving do. Six people asked where it came from.',
    author: 'Tom B.',
    shop: 'Shoreditch',
    rating: 5,
    product: 'Pistachio princess',
    image: '/images/cakes/cake-pistachio-princess.webp',
    rotate: 2.4,
    offset: 0.4,
  },
  {
    id: 'note-chocolate',
    quote: 'I come in for the coffee and leave with a chocolate cake. Every single time.',
    author: 'Priya N.',
    shop: 'Notting Hill',
    rating: 4,
    product: 'Chocolate drip cake',
    image: '/images/cakes/cake-chocolate-drip.webp',
    rotate: -2.6,
    offset: 5.6,
  },
  {
    id: 'note-strawberry',
    quote: 'The strawberry layer is the only reason my family behaves at Sunday lunch.',
    author: 'Marco D.',
    shop: 'Marylebone',
    rating: 5,
    product: 'Strawberry layer cake',
    image: '/images/cakes/cake-strawberry-layer.webp',
    rotate: 3.2,
    offset: 2.2,
  },
  {
    id: 'note-caramel',
    quote: 'Warm caramel cake, flat white, window seat. That is my Saturday.',
    author: 'Elin S.',
    shop: 'Shoreditch',
    rating: 5,
    product: 'Caramel drip cake',
    image: '/images/cakes/cake-caramel-drip.webp',
    rotate: -3.4,
    offset: 4.8,
  },
];

export function noteAverage(notes: CounterNote[]): number {
  if (notes.length === 0) return 0;
  return notes.reduce((total, note) => total + note.rating, 0) / notes.length;
}
