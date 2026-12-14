import { clsx } from 'clsx';

interface TagProps {
  label: string;
  onClick?: () => void;
  active?: boolean;
  className?: string;
}

export function Tag({ label, onClick, active = false, className }: TagProps) {
  const base = clsx(
    'inline-flex items-center px-3 py-1 rounded-pill text-xs font-sans font-medium',
    'border transition-colors duration-150 cursor-pointer select-none',
    active
      ? 'border-accent bg-accent text-brown-900'
      : 'border-border text-text-secondary hover:border-accent hover:text-accent-ink',
    className
  );

  return (
    <button type="button" className={base} onClick={onClick}>
      {label}
    </button>
  );
}
