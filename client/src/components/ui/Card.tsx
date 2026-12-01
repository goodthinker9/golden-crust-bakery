import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import { fadeUp } from '@/lib/animations';

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  animate?: boolean;
  onClick?: () => void;
}

export function Card({ children, className, hover = true, animate = false, onClick }: CardProps) {
  const base = clsx(
    'bg-surface rounded-2xl border border-border overflow-hidden',
    hover && 'transition-shadow duration-300 hover:shadow-card-hover cursor-pointer',
    'shadow-card',
    className
  );

  if (animate) {
    return (
      <motion.div
        className={base}
        variants={fadeUp}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-80px' }}
        onClick={onClick}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div className={base} onClick={onClick}>
      {children}
    </div>
  );
}
