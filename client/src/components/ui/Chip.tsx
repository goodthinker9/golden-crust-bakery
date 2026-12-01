import { clsx } from 'clsx';

type ChipVariant = 'default' | 'gold' | 'green' | 'muted';

interface ChipProps {
  label: string;
  variant?: ChipVariant;
  size?: 'sm' | 'md';
  className?: string;
}

const variantClasses: Record<ChipVariant, string> = {
  default: 'bg-cream-100 text-brown-800 dark:bg-brown-800 dark:text-cream-100',
  gold:    'bg-gold-300/30 text-brown-700 dark:bg-gold-500/20 dark:text-gold-300',
  green:   'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  muted:   'bg-cream-200 text-text-muted dark:bg-brown-700 dark:text-brown-400',
};

export function Chip({ label, variant = 'default', size = 'sm', className }: ChipProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center font-sans font-medium rounded-pill',
        size === 'sm' ? 'px-2.5 py-0.5 text-2xs tracking-wide' : 'px-3 py-1 text-xs',
        variantClasses[variant],
        className
      )}
    >
      {label}
    </span>
  );
}
