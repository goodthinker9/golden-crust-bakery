/** Formatting helpers shared by the dashboard pages. */

export function formatMoney(value: number | string | null | undefined): string {
  const amount = Number(value ?? 0);
  return `£${amount.toFixed(2)}`;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysISO(date: string, days: number): string {
  const next = new Date(`${date}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

/** "2026-12-05" → "Fri 5 Dec" */
export function formatDay(value: string): string {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function initials(name: string | null | undefined): string {
  if (!name) return '?';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export const STATUS_TONES: Record<string, string> = {
  pending:
    'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200',
  confirmed: 'bg-blue-100 text-blue-800 dark:bg-blue-400/15 dark:text-blue-200',
  ready:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200',
  collected:
    'bg-cream-200 text-text-secondary dark:bg-brown-700 dark:text-cream-100',
  cancelled: 'bg-red-100 text-red-700 dark:bg-red-400/15 dark:text-red-200',
};
