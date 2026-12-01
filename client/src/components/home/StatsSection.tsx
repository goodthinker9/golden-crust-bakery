import { motion } from 'framer-motion';
import { CounterUp } from '@/components/ui/CounterUp';
import { staggerContainer, staggerItem } from '@/lib/animations';

const STATS = [
  { value: 2015, suffix: '', label: 'Year we opened', prefix: '' },
  { value: 729, suffix: '', label: 'Croissant layers', prefix: '' },
  { value: 3, suffix: ' branches', label: 'Across London', prefix: '' },
  { value: 50000, suffix: '+', label: 'Loaves baked last year', prefix: '' },
];

export default function StatsSection() {
  return (
    <section className="bg-brown-900 text-cream-50 py-20 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <motion.div
          className="grid grid-cols-2 md:grid-cols-4 gap-10"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          {STATS.map((s) => (
            <motion.div key={s.label} variants={staggerItem} className="text-center">
              <p className="font-display text-5xl md:text-6xl text-gold-400 tabular-nums">
                <CounterUp to={s.value} suffix={s.suffix} prefix={s.prefix} duration={2000} />
              </p>
              <p className="font-sans text-sm text-brown-400 mt-2">{s.label}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
