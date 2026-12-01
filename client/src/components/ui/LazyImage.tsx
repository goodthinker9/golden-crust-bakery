import { useState } from 'react';
import { clsx } from 'clsx';

interface LazyImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  objectFit?: 'cover' | 'contain' | 'fill';
}

export function LazyImage({ src, alt, width, height, className, objectFit = 'cover' }: LazyImageProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className={clsx('relative overflow-hidden bg-cream-100 dark:bg-brown-800', className)}>
      {!loaded && (
        <div className="absolute inset-0 animate-pulse bg-cream-200 dark:bg-brown-700" />
      )}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={clsx(
          'w-full h-full transition-opacity duration-300',
          `object-${objectFit}`,
          loaded ? 'opacity-100' : 'opacity-0'
        )}
      />
    </div>
  );
}
