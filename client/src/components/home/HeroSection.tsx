import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useBranchToday } from '@/hooks/useBranches';
import { Button } from '@/components/ui/Button';
import { Marquee } from '@/components/layout/Marquee';
import { staggerContainer, staggerItem } from '@/lib/animations';
import type { InventoryItem } from '@/types/api';

const CROISSANT_IMAGE = 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=800&q=85';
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
    <section className="home-hero">
      <motion.div
        className="home-hero__backdrop pointer-events-none"
        initial={{ opacity: 0, scale: 1.06 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.4, ease: [0.19, 1, 0.22, 1] }}
        style={{ backgroundImage: `url("${CROISSANT_IMAGE}")` }}
        aria-hidden
      />

      <div className="home-hero__veil" aria-hidden />

      <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center px-4 pb-20 pt-24 text-center sm:px-6">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="font-sans text-xs font-semibold tracking-widest uppercase text-text-secondary"
        >
          London's neighbourhood bakery · Baked fresh every morning
        </motion.p>

        <motion.h1
          className="home-hero__title"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          aria-label="Baked at five."
        >
          <motion.span variants={staggerItem}>Baked</motion.span>
          <motion.span variants={staggerItem} className="home-hero__product" style={{ rotate: -3 }}>
            <img src={CROISSANT_IMAGE} alt="" />
            <span>
              Butter croissant
              <small>27 layers · out at 06:40</small>
            </span>
          </motion.span>
          <motion.span variants={staggerItem}>at five.</motion.span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.5 }}
          className="mt-5 max-w-xl text-balance font-sans text-base text-text-secondary md:text-lg"
        >
          Sourdough, flaky pastries, and coffee made before the city wakes.
          Come early; when today's bake is gone, it is gone.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.4 }}
          className="mt-7 flex flex-wrap justify-center gap-3"
        >
          <Link to="/order">
            <Button size="lg" magnetic>Pre-order for tomorrow <span aria-hidden>→</span></Button>
          </Link>
          <Link to="/menu">
            <Button size="lg" variant="outline">Explore the menu</Button>
          </Link>
        </motion.div>

        <div className="mt-5">
          <LiveChip slug="marylebone" />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 0.6 }}
        className="absolute bottom-0 left-0 right-0 border-t border-border bg-background/70 py-4 backdrop-blur-sm"
      >
        <Marquee items={MARQUEE_ITEMS} speed="normal" />
      </motion.div>
    </section>
  );
}
