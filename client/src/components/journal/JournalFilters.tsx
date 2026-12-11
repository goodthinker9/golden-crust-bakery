import { LayoutGroup, m, useReducedMotion } from 'framer-motion';

interface JournalFiltersProps {
  tags: string[];
  counts: Record<string, number>;
  active: string;
  onChange: (tag: string) => void;
}

function label(tag: string) {
  return tag === 'all' ? 'All stories' : tag;
}

export function JournalFilters({ tags, counts, active, onChange }: JournalFiltersProps) {
  const reduce = useReducedMotion();

  return (
    <LayoutGroup id="jrn-filters">
      <div className="jrn-filters" role="group" aria-label="Filter stories by topic">
        {tags.map((tag) => {
          const selected = active === tag;
          return (
            <button
              key={tag}
              type="button"
              className={`jrn-filter ${selected ? 'is-active' : ''}`}
              onClick={() => onChange(tag)}
              aria-pressed={selected}
            >
              {selected && (
                <m.span
                  layoutId={reduce ? undefined : 'jrn-filter-pill'}
                  className="jrn-filter__pill"
                  aria-hidden
                  transition={{ type: 'spring', stiffness: 340, damping: 32 }}
                />
              )}
              <span className="jrn-filter__label">{label(tag)}</span>
              <span className="jrn-filter__count">{String(counts[tag] ?? 0).padStart(2, '0')}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
