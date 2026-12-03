import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { CounterUp } from '@/components/ui/CounterUp';
import { staggerContainer, staggerItem } from '@/lib/animations';

const STATS = [
  {
    value: 1200,
    suffix: '',
    label: 'croissants a week',
    image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=120&q=70',
    link: '/menu/butter-croissant',
  },
  {
    value: 36,
    suffix: ' h',
    label: 'in every sourdough',
    image: 'https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=120&q=70',
    link: '/menu/country-sourdough',
  },
  {
    value: 729,
    suffix: '',
    label: 'layers of butter',
    image: 'https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=120&q=70',
    link: '/menu/butter-croissant',
  },
  {
    value: 0,
    suffix: '',
    label: 'kept for tomorrow',
    image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=120&q=70',
    link: '/menu',
  },
];

export default function StatsSection() {
  return (
    <section className="bg-brown-900 text-cream-50 py-20 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        {/* Eyebrow + headline */}
        <motion.div
          className="mb-14"
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <p className="font-sans text-xs font-semibold uppercase tracking-widest text-brown-400 mb-3">
            11:00 — By the numbers
          </p>
          <h2 className="font-display text-4xl md:text-5xl text-cream-50 leading-tight">
            Counted every morning.
          </h2>
          <p className="font-sans text-base text-brown-400 mt-3 max-w-md">
            One bake a day, at five. These are the numbers we check before the doors open.
          </p>
        </motion.div>

        <motion.div
          className="grid grid-cols-2 md:grid-cols-4 gap-10"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          {STATS.map((s) => (
            <motion.div key={s.label} variants={staggerItem} className="flex flex-col gap-3">
              <Link to={s.link} className="shrink-0 self-start">
                <img
                  src={s.image}
                  alt=""
                  width={48}
                  height={48}
                  loading="lazy"
                  className="w-12 h-12 rounded-xl object-cover opacity-80 hover:opacity-100 transition-opacity"
                />
              </Link>
              <p className="font-display text-5xl md:text-6xl text-gold-400 tabular-nums leading-none">
                <CounterUp to={s.value} suffix={s.suffix} duration={2000} />
              </p>
              <p className="font-sans text-sm text-brown-400 leading-snug">{s.label}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
