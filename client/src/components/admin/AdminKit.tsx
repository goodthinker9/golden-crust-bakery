import { ReactNode, useEffect } from 'react';
import { clsx } from 'clsx';

// ── Form control styles ─────────────────────────────────────
export const inputClass =
  'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text-primary ' +
  'placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent/60';

export const selectClass = inputClass + ' pr-8';

export const textareaClass =
  'w-full rounded-lg border border-border bg-surface p-3 text-sm text-text-primary ' +
  'placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent/60';

export const labelClass =
  'block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1.5';

// ── Page header ──────────────────────────────────────────────
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
      <div>
        {eyebrow && (
          <p className="text-2xs font-semibold uppercase tracking-widest text-accent-ink mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-2xl sm:text-3xl text-text-primary">{title}</h1>
        {description && (
          <p className="mt-1 max-w-2xl text-sm text-text-muted">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// ── Stat card ────────────────────────────────────────────────
export function StatCard({
  label,
  value,
  note,
  accent,
}: {
  label: string;
  value: string | number;
  note?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={clsx(
        'rounded-2xl border p-4 sm:p-5 transition-colors',
        accent
          ? 'border-gold-500/40 bg-gold-300/15 dark:bg-gold-500/10'
          : 'border-border bg-surface'
      )}
    >
      <p className="text-2xs font-semibold uppercase tracking-widest text-text-muted">
        {label}
      </p>
      <p className="mt-2 font-display text-2xl sm:text-3xl tabular-nums text-text-primary">
        {value}
      </p>
      {note && <p className="mt-1 text-xs text-text-muted">{note}</p>}
    </div>
  );
}

// ── Badge ────────────────────────────────────────────────────
export function Badge({
  children,
  tone = 'bg-cream-100 text-text-secondary dark:bg-brown-700 dark:text-cream-100',
}: {
  children: ReactNode;
  tone?: string;
}) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-2xs font-semibold capitalize',
        tone
      )}
    >
      {children}
    </span>
  );
}

// ── Table shell ──────────────────────────────────────────────
export function TableShell({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
      <table className="w-full min-w-[640px] text-sm">{children}</table>
    </div>
  );
}

export function Th({
  children,
  className,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <th
      className={clsx(
        'whitespace-nowrap border-b border-border bg-cream-100/60 px-4 py-3 text-left',
        'text-2xs font-semibold uppercase tracking-widest text-text-muted',
        'dark:bg-brown-800/60',
        className
      )}
    >
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          className="inline-flex items-center gap-1 hover:text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {children}
        </button>
      ) : (
        children
      )}
    </th>
  );
}

export function Td({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <td className={clsx('border-b border-border/70 px-4 py-3 align-middle', className)}>
      {children}
    </td>
  );
}

// ── Pagination ───────────────────────────────────────────────
export function Pagination({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
      <span>
        {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
      </span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          className="rounded-lg border border-border px-3 py-1.5 font-medium text-text-secondary hover:border-accent disabled:opacity-40"
        >
          Previous
        </button>
        <span className="tabular-nums">
          Page {page} / {pages}
        </span>
        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= pages}
          className="rounded-lg border border-border px-3 py-1.5 font-medium text-text-secondary hover:border-accent disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

// ── Field ────────────────────────────────────────────────────
export function Field({
  label,
  children,
  hint,
  className,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={clsx('block', className)}>
      <span className={labelClass}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-2xs text-text-muted">{hint}</span>}
    </label>
  );
}

// ── Confirm dialog ───────────────────────────────────────────
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = false,
  loading = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close dialog"
        onClick={onClose}
        className="absolute inset-0 bg-brown-900/60 backdrop-blur-sm"
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl"
      >
        <h2 className="font-display text-xl text-text-primary">{title}</h2>
        {description && <p className="mt-2 text-sm text-text-muted">{description}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-secondary hover:border-accent"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={clsx(
              'rounded-lg px-4 py-2 text-sm font-semibold text-cream-50 disabled:opacity-50',
              destructive ? 'bg-red-600 hover:bg-red-700' : 'bg-brown-900 hover:bg-brown-700'
            )}
          >
            {loading ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Loading skeleton ─────────────────────────────────────────
export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="h-10 bg-cream-100/60 dark:bg-brown-800/60" />
      {Array.from({ length: rows }).map((_, row) => (
        <div key={row} className="flex gap-4 border-t border-border/70 px-4 py-3.5">
          {Array.from({ length: cols }).map((__, col) => (
            <div
              key={col}
              className="h-4 flex-1 animate-pulse rounded bg-cream-200 dark:bg-brown-700"
              style={{ maxWidth: col === 0 ? '8rem' : undefined }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

// ── Empty state ──────────────────────────────────────────────
export function AdminEmpty({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-surface/50 px-6 py-16 text-center">
      <span className="text-2xl" aria-hidden="true">
        🥐
      </span>
      <h3 className="font-display text-lg text-text-primary">{title}</h3>
      {description && <p className="max-w-sm text-sm text-text-muted">{description}</p>}
      {action}
    </div>
  );
}
