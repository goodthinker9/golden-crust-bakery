import { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, icon = '🫙', action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
      <span className="text-5xl" aria-hidden="true">{icon}</span>
      <h3 className="font-display text-xl text-text-primary">{title}</h3>
      {description && <p className="text-text-muted text-sm max-w-sm text-balance">{description}</p>}
      {action}
    </div>
  );
}
