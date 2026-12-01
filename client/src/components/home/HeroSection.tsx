import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useBranchToday } from '@/hooks/useBranches';
import { Button } from '@/components/ui/Button';
import { Marquee } from '@/components/layout/Marquee';
import { staggerContainer, staggerItem } from '@/lib/animations';
import type { InventoryItem } from '@/types/api';

const HEADLINE_WORDS = ['Bread', 'worth', 'waking', 'up', 'for.'];
const MARQUEE_ITEMS = [
  'Country Sourdough',
  'Butter Croissant',
  'Pain au Chocolat',
  'Celebration Cakes',
  'Single-Origin Coffee',
  'Cardamom Morning Bun',
  'Tahini Blondie',
  'Vegan Brownie',
  'Spinach Quiche',
  'Seeded Rye',
];

// Floating product chip from live inventory data
function LiveChip({ slug }: { slug: string }) {
  const { data: inventory = [] } = useBranchToday(slug);
  const available = (inventory as InventoryItem[]).filter((i) => !i.sold_out_at && i.qty_left > 0);
  const item = available[0];

  if (!item?.products) return null;

  const readyTime = item.ready_at
    ? new Date(item.ready_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    : null;
  const isLow = item.qty_left <= 5;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: 1.2, duration: 0.5 }}
      className="inline-flex items-center gap-2 px-4 py-2 bg-surface/90 backdrop-blur-sm border border-border rounded-full shadow-card text-sm font-sans"
    >
      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
      <span className="font-medium text-text-primary">{item.products.name}</span>
      {readyTime && <span className="text-text-muted">· out of the oven {readyTime}</span>}
      {isLow && (
        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
          Last few
        </span>
      )}
    </motion.div>
  );
}

export default function HeroSection() {
  return (
    <section className="relative min-h-[95dvh] flex flex-col items-center justify-center overflow-hidden">
      {/* Warm gradient background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(229,207,166,0.3) 0%, transparent 70%)',
        }}
        aria-hidden
      />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 flex flex-col items-center text-center gap-8">
        {/* Eyebrow */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="font-sans text-xs tracking-widest uppercase text-text-muted"
        >
          London's neighbourhood bakery · Est. 2015
        </motion.p>

        {/* Word-by-word headline */}
        <motion.h1
          className="font-display text-6xl sm:text-7xl md:text-8xl leading-none tracking-tighter text-brown-900 dark:text-cream-50 text-balance"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          aria-label="Bread worth waking up for."
        >
          {HEADLINE_WORDS.map((word, i) => (
            <motion.span
              key={i}
              variants={staggerItem}
              className={`inline-block mr-[0.2em] ${i === HEADLINE_WORDS.length - 1 ? 'text-accent' : ''}`}
            >
              {word}
            </motion.span>
          ))}
        </motion.h1>

        {/* Subhead */}
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.5 }}
          className="font-sans text-base md:text-lg text-text-secondary max-w-lg text-balance"
        >
          Handcrafted sourdoughs, 72-hour croissants, celebration cakes, and
          single-origin coffee across three London branches. Open from 07:00 daily.
        </motion.p>

        {/* Live chip */}
        <LiveChip slug="marylebone" />

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.4, duration: 0.4 }}
          className="flex gap-3 flex-wrap justify-center"
        >
          <Link to="/order">
            <Button size="lg" magnetic>Pre-order now</Button>
          </Link>
          <Link to="/menu">
            <Button size="lg" variant="outline">See the menu</Button>
          </Link>
        </motion.div>
      </div>

      {/* Marquee strip */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6, duration: 0.6 }}
        className="absolute bottom-0 left-0 right-0 border-t border-border py-4 bg-background/70 backdrop-blur-sm"
      >
        <Marquee items={MARQUEE_ITEMS} speed="normal" />
      </motion.div>
    </section>
  );
}
