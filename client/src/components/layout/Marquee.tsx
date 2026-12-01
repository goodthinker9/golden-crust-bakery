import { clsx } from 'clsx';

interface MarqueeProps {
  items: string[];
  speed?: 'slow' | 'normal' | 'fast';
  separator?: string;
  className?: string;
}

const durationMap = {
  slow:   'animate-[marquee_40s_linear_infinite]',
  normal: 'animate-marquee',
  fast:   'animate-[marquee_14s_linear_infinite]',
};

export function Marquee({ items, speed = 'normal', separator = '·', className }: MarqueeProps) {
  // Duplicate items so the loop is seamless
  const doubled = [...items, ...items];

  return (
    <div
      className={clsx('overflow-hidden whitespace-nowrap select-none', className)}
      aria-hidden="true"
    >
      <div className={clsx('inline-flex', durationMap[speed])}>
        {doubled.map((item, i) => (
          <span key={i} className="font-display text-sm md:text-base italic text-text-muted px-5">
            {item}
            <span className="mx-5 not-italic font-sans text-gold-400">{separator}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
