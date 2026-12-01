import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Card } from '@/components/ui/Card';
import { Marquee } from '@/components/layout/Marquee';
import { staggerContainer, staggerItem, fadeUp } from '@/lib/animations';

const MARQUEE_ITEMS = [
  'Country Sourdough',
  'Butter Croissant',
  'Celebration Cakes',
  'Single-Origin Coffee',
  'Pain au Chocolat',
  'Custom Orders',
  'Fresh Every Morning',
];

const FEATURES = [
  {
    eyebrow: '05:00 — The oven wakes up',
    title: 'Baked before sunrise',
    body: 'Every loaf is shaped by hand and slow-fermented overnight. By the time you arrive, the crust is still crackling.',
    link: '/journal',
    linkLabel: 'Read the journal',
  },
  {
    eyebrow: '72 hours — The lamination',
    title: 'Croissants built on patience',
    body: "Three days of folding, chilling and resting. 700+ layers. It's the only way we know to make one worth eating.",
    link: '/menu',
    linkLabel: 'See the pastries',
  },
  {
    eyebrow: 'Bespoke — Your occasion',
    title: 'Cakes made for the moment',
    body: 'From wedding tiers to birthday smash cakes, every celebration cake is designed and made to order at our Marylebone studio.',
    link: '/cakes',
    linkLabel: 'Order a cake',
  },
];

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative min-h-[90dvh] flex flex-col items-center justify-center text-center px-4 overflow-hidden">
        {/* Background tint */}
        <div className="absolute inset-0 bg-gradient-to-b from-cream-100/60 to-background pointer-events-none" />

        <motion.div
          className="relative z-10 max-w-3xl mx-auto flex flex-col items-center gap-6"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          <motion.p
            variants={staggerItem}
            className="font-sans text-xs tracking-widest uppercase text-text-muted"
          >
            London's neighbourhood bakery
          </motion.p>

          <motion.h1
            variants={staggerItem}
            className="font-display text-5xl sm:text-7xl md:text-8xl leading-none tracking-tighter text-brown-900 dark:text-cream-50 text-balance"
          >
            Bread worth<br />
            <em className="text-accent not-italic">waking up for.</em>
          </motion.h1>

          <motion.p
            variants={staggerItem}
            className="font-sans text-base md:text-lg text-text-secondary max-w-lg text-balance"
          >
            Handcrafted sourdoughs, 72-hour croissants and celebration cakes
            across three London branches. Open from 07:00 daily.
          </motion.p>

          <motion.div variants={staggerItem} className="flex gap-3 flex-wrap justify-center">
            <Link to="/menu">
              <Button size="lg" magnetic>Explore the menu</Button>
            </Link>
            <Link to="/locations">
              <Button size="lg" variant="outline">Find a branch</Button>
            </Link>
          </motion.div>
        </motion.div>
      </section>

      {/* Marquee strip */}
      <div className="border-y border-border py-4 overflow-hidden">
        <Marquee items={MARQUEE_ITEMS} speed="normal" />
      </div>

      {/* Feature cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-section">
        <SectionHeader
          eyebrow="Why Golden Crust"
          title="Craft in every detail"
          subtitle="We're not a chain trying to look artisan. We're a bakery that cares about the process as much as the result."
          className="mb-14"
        />

        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          {FEATURES.map((f) => (
            <motion.div key={f.title} variants={staggerItem}>
              <Card className="p-7 h-full flex flex-col gap-4">
                <p className="font-sans text-2xs tracking-widest uppercase text-text-muted">
                  {f.eyebrow}
                </p>
                <h3 className="font-display text-2xl text-text-primary">{f.title}</h3>
                <p className="font-sans text-sm text-text-secondary leading-relaxed flex-1">
                  {f.body}
                </p>
                <Link
                  to={f.link}
                  className="text-sm font-sans font-medium text-accent hover:underline"
                >
                  {f.linkLabel} →
                </Link>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* CTA strip */}
      <motion.section
        className="bg-brown-900 text-cream-50"
        variants={fadeUp}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 md:py-20 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-3xl md:text-4xl text-cream-50 mb-2">
              Ready to order?
            </h2>
            <p className="text-brown-400 text-base">
              Pre-order your loaves, book a celebration cake, or enquire about catering.
            </p>
          </div>
          <Link to="/order">
            <Button size="lg" variant="primary" magnetic>
              Place an order
            </Button>
          </Link>
        </div>
      </motion.section>
    </>
  );
}
