import { forwardRef, ButtonHTMLAttributes } from 'react';
import { motion, HTMLMotionProps } from 'framer-motion';
import { clsx } from 'clsx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline';
type Size    = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  magnetic?: boolean;
  as?: 'button' | 'a';
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-brown-900 text-cream-50 hover:bg-brown-700 shadow-sm hover:shadow-md active:scale-[0.98]',
  secondary:
    'bg-brown-900 text-cream-50 dark:bg-cream-50 dark:text-brown-900 hover:opacity-90',
  ghost:
    'bg-transparent text-text-primary hover:bg-cream-100 dark:hover:bg-brown-800',
  outline:
    'border border-border text-text-primary hover:border-accent hover:text-accent bg-transparent',
};

const sizeClasses: Record<Size, string> = {
  sm: 'h-9 px-4 text-sm rounded-full gap-1.5',
  md: 'h-11 px-6 text-sm rounded-full gap-2',
  lg: 'h-13 px-8 text-base rounded-full gap-2.5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      magnetic = false,
      className,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const base = clsx(
      'inline-flex items-center justify-center font-sans font-medium',
      'transition-all duration-200 select-none cursor-pointer',
      'focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
      'disabled:opacity-50 disabled:pointer-events-none',
      variantClasses[variant],
      sizeClasses[size],
      className
    );

    const motionProps: Partial<HTMLMotionProps<'button'>> = magnetic
      ? { whileHover: { scale: 1.04 }, whileTap: { scale: 0.97 } }
      : { whileTap: { scale: 0.98 } };

    return (
      <motion.button
        ref={ref}
        className={base}
        disabled={disabled || loading}
        {...motionProps}
        {...(props as HTMLMotionProps<'button'>)}
      >
        {loading && (
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12" cy="12" r="10"
              stroke="currentColor" strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v8z"
            />
          </svg>
        )}
        {children}
      </motion.button>
    );
  }
);

Button.displayName = 'Button';
