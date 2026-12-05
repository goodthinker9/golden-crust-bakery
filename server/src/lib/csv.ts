/**
 * Minimal CSV writer used by the admin export endpoints.
 *
 * Spreadsheet formula injection: a text cell beginning with = + - @ TAB or CR
 * is executed as a formula by Excel/Sheets when the file is opened. Such cells
 * are prefixed with a single quote, which spreadsheets treat as literal text.
 * Numbers are left untouched so negative numeric values stay numeric.
 */

const RISKY_PREFIX = /^[=+\-@\t\r]/;

function neutralise(value: string): string {
  return RISKY_PREFIX.test(value) ? `'${value}` : value;
}

function escape(value: string | number | null): string {
  if (value === null || value === undefined) return '';

  const raw = typeof value === 'string' ? neutralise(value) : String(value);
  return /[",\n\r]/.test(raw) ? `"${raw.replace(/"/g, '""')}"` : raw;
}

export function toCsv(
  headers: string[],
  rows: Array<Array<string | number | null>>
): string {
  return [
    headers.map((header) => escape(header)).join(','),
    ...rows.map((row) => row.map((cell) => escape(cell)).join(',')),
  ].join('\n');
}
