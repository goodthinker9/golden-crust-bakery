import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useBranchToday } from '@/hooks/useBranches';
import { Marquee } from '@/components/layout/Marquee';
import { staggerContainer, staggerItem } from '@/lib/animations';
import { formatLondonTime } from '@/lib/londonTime';
import type { InventoryItem } from '@/types/api';

const CROISSANT_IMAGE = 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=800&q=85';
const BAKERY_IMAGE = 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=2400&q=85';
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

function LiveProductCard({ slug }: { slug: string }) {
  const { data: inventory = [] } = useBranchToday(slug);
  const available = (inventory as InventoryItem[]).filter((i) => !i.sold_out_at && i.qty_left > 0);
  const item = available[0];

  if (!item?.products) return null;

  const readyTime = item.ready_at
    ? formatLondonTime(new Date(item.ready_at))
    : null;
  const isLow = item.qty_left <= 5;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, rotate: 8 }}
      animate={{ opacity: 1, y: 0, rotate: 3 }}
      transition={{ delay: 0.9, duration: 0.55 }}
      className="home-hero__availability"
    >
      <Link to={`/menu/${item.products.slug}`} className="home-hero__availability-link">
        <img
          src={item.products.image_url ?? CROISSANT_IMAGE}
          alt=""
          className="home-hero__availability-image"
        />
        <span className="home-hero__availability-copy">
          <span className="home-hero__availability-badge">{isLow ? 'Last few' : 'Fresh today'}</span>
          <strong>{item.products.name}</strong>
          <small>
            £{item.products.price.toFixed(2)}
            {readyTime ? ` · out at ${readyTime}` : ` · ${item.qty_left} left`}
          </small>
        </span>
      </Link>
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
        style={{ backgroundImage: `url("${BAKERY_IMAGE}")` }}
        aria-hidden
      />

      <div className="home-hero__veil" aria-hidden />

      <div className="home-hero__content">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="font-sans text-xs font-semibold tracking-widest uppercase text-text-secondary"
        >
          A small bakery in London · Open daily 7 am to 6 pm
        </motion.p>

        <div className="home-hero__title-wrap">
          <motion.h1
            className="home-hero__title"
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            aria-label="Baked at five. Gone by noon."
          >
            <motion.span variants={staggerItem}>Baked</motion.span>
            <motion.span variants={staggerItem} className="home-hero__title-line2">Gone</motion.span>
            <motion.span variants={staggerItem}>at five.</motion.span>
            <motion.span variants={staggerItem} className="home-hero__title-line2">by noon.</motion.span>
          </motion.h1>
          <motion.img
            className="home-hero__pastry"
            src={CROISSANT_IMAGE}
            alt=""
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.82, rotate: -15 }}
            animate={{ opacity: 1, scale: 1, rotate: -8 }}
            transition={{ delay: 0.45, duration: 0.65, ease: [0.19, 1, 0.22, 1] }}
          />
          <LiveProductCard slug="marylebone" />
        </div>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55, duration: 0.5 }}
          className="mx-auto mt-5 max-w-xl text-center text-balance font-sans text-base text-text-secondary md:text-lg"
        >
          Everything is baked here before sunrise and poured to order,
          until the shelves are empty.
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
          className="mt-2 text-center font-sans text-xs italic tracking-wide text-text-muted"
        >
          05:00 · just out · gone by noon
        </motion.p>

        <motion.div
          className="home-hero__actions"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.4 }}
        >
          <Link to="/order" className="home-hero__cta home-hero__cta--primary">
            Pre-order <span aria-hidden>→</span>
          </Link>
          <Link to="/menu" className="home-hero__cta home-hero__cta--outline">
            See the menu
          </Link>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 0.6 }}
        className="home-hero__marquee"
      >
        <Marquee items={MARQUEE_ITEMS} speed="normal" />
      </motion.div>
    </section>
  );
}
