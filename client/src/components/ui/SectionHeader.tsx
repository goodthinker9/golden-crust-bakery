import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import { fadeUp, staggerContainer } from '@/lib/animations';

interface SectionHeaderProps {
  eyebrow?: string;      // e.g. "05:00 — How the morning goes"
  title: ReactNode;
  subtitle?: string;
  align?: 'left' | 'center';
  className?: string;
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  className,
}: SectionHeaderProps) {
  return (
    <motion.div
      className={clsx(
        'flex flex-col gap-3',
        align === 'center' && 'items-center text-center',
        className
      )}
      variants={staggerContainer}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-60px' }}
    >
      {eyebrow && (
        <motion.p
          variants={fadeUp}
          className="font-sans text-xs font-medium tracking-widest uppercase text-text-muted"
        >
          {eyebrow}
        </motion.p>
      )}
      <motion.h2
        variants={fadeUp}
        className="font-display text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl text-text-primary leading-[0.98] text-balance"
      >
        {title}
      </motion.h2>
      {subtitle && (
        <motion.p
          variants={fadeUp}
          className="font-sans text-base md:text-lg text-text-secondary max-w-2xl text-balance"
        >
          {subtitle}
        </motion.p>
      )}
    </motion.div>
  );
}
