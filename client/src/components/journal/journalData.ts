import type { JournalPost } from '@/types/api';

/**
 * Shown when the API returns no stories, so the page keeps its full layout.
 * Story text is original to Golden Crust.
 */
export const DEMO_POSTS: JournalPost[] = [
  {
    id: 'demo-bake-at-five',
    author_id: null,
    title: 'Why we bake at five',
    slug: 'why-we-bake-at-five',
    excerpt: 'A croissant is best in its first three hours. So the oven goes on at four.',
    body: 'The first tray goes in at four. By five the shop smells of butter and the street is still quiet.',
    cover_url: '/images/locations/loc-marylebone.webp',
    tags: ['Bakery'],
    published_at: '2026-09-26T07:00:00.000Z',
    is_published: true,
    created_at: '2026-09-26T07:00:00.000Z',
    updated_at: '2026-09-26T07:00:00.000Z',
  },
  {
    id: 'demo-starter',
    author_id: null,
    title: 'How to keep a sourdough starter alive',
    slug: 'how-to-keep-a-sourdough-starter-alive',
    excerpt: 'Cut it down, keep it out of the fridge, and what to do on day five.',
    body: 'A starter is a pet with strong opinions. Feed it twice a day and keep it warm.',
    cover_url: '/images/coffee/pour-over.webp',
    tags: ['Guide'],
    published_at: '2026-09-19T07:00:00.000Z',
    is_published: true,
    created_at: '2026-09-19T07:00:00.000Z',
    updated_at: '2026-09-19T07:00:00.000Z',
  },
  {
    id: 'demo-flat-white',
    author_id: null,
    title: 'What makes a proper flat white',
    slug: 'what-makes-a-proper-flat-white',
    excerpt: 'The roast, the water and why we pour every cup by hand.',
    body: 'A flat white is a small drink with nowhere to hide. The milk has to be right.',
    cover_url: '/images/coffee/cup.webp',
    tags: ['Coffee bar'],
    published_at: '2026-08-30T07:00:00.000Z',
    is_published: true,
    created_at: '2026-08-30T07:00:00.000Z',
    updated_at: '2026-08-30T07:00:00.000Z',
  },
  {
    id: 'demo-cake-week',
    author_id: null,
    title: 'A week of cake orders, in numbers',
    slug: 'a-week-of-cake-orders-in-numbers',
    excerpt: 'Six hundred layers, one small oven and a lot of cold butter.',
    body: 'Monday is quiet. Thursday is not. Here is what a week of cake orders looks like.',
    cover_url: '/images/cakes/cake-strawberry-layer.webp',
    tags: ['Bakery'],
    published_at: '2026-08-12T07:00:00.000Z',
    is_published: true,
    created_at: '2026-08-12T07:00:00.000Z',
    updated_at: '2026-08-12T07:00:00.000Z',
  },
];

/** Two-digit story count, as used in the eyebrow line. */
export function storyCount(total: number): string {
  return String(total).padStart(2, '0');
}

/** Small caps meta line: tag · minutes · date. */
export function storyMeta(post: JournalPost): string {
  const words = post.body.trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.round(words / 200));
  const date = post.published_at
    ? new Date(post.published_at).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;
  return [post.tags[0], `${minutes} min`, date].filter(Boolean).join(' · ').toUpperCase();
}

export function readingTime(post: JournalPost): number {
  return Math.max(1, Math.round(post.body.trim().split(/\s+/).length / 200));
}
