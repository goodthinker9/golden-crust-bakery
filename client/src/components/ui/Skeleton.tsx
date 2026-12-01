import { clsx } from 'clsx';

interface SkeletonProps {
  className?: string;
  rounded?: 'sm' | 'md' | 'lg' | 'full';
}

export function Skeleton({ className, rounded = 'md' }: SkeletonProps) {
  const roundedClass = {
    sm:   'rounded',
    md:   'rounded-lg',
    lg:   'rounded-2xl',
    full: 'rounded-full',
  }[rounded];

  return (
    <div
      className={clsx(
        'animate-pulse bg-cream-200 dark:bg-brown-700',
        roundedClass,
        className
      )}
      aria-hidden="true"
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="bg-surface rounded-2xl border border-border overflow-hidden shadow-card">
      <Skeleton className="w-full aspect-[4/3]" rounded="sm" />
      <div className="p-4 flex flex-col gap-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <div className="flex justify-between items-center mt-1">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-9 w-24" rounded="lg" />
        </div>
      </div>
    </div>
  );
}
