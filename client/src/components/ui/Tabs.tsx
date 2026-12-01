import { useState, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';

interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

interface TabsProps {
  items: TabItem[];
  defaultTab?: string;
  className?: string;
}

export function Tabs({ items, defaultTab, className }: TabsProps) {
  const [active, setActive] = useState(defaultTab ?? items[0]?.id);

  return (
    <div className={className}>
      {/* Tab bar */}
      <div className="flex gap-1 p-1 bg-cream-100 dark:bg-brown-800 rounded-xl w-fit">
        {items.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActive(tab.id)}
            className={clsx(
              'relative px-4 py-2 text-sm font-sans font-medium rounded-lg transition-colors duration-150',
              active === tab.id
                ? 'text-text-primary'
                : 'text-text-muted hover:text-text-secondary'
            )}
          >
            {active === tab.id && (
              <motion.span
                layoutId="tab-bg"
                className="absolute inset-0 bg-surface shadow-sm rounded-lg"
                transition={{ type: 'spring', stiffness: 400, damping: 35 }}
              />
            )}
            <span className="relative z-10">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Panel */}
      <div className="mt-6">
        {items.find((t) => t.id === active)?.content}
      </div>
    </div>
  );
}
