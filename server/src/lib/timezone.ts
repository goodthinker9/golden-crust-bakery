/**
 * Timezone helpers shared by inventory and order code.
 *
 * Bakery-local wall times (07:30 ready time, today's date) must be computed
 * in BAKERY_TZ, never in the host's UTC clock.
 */

export function bakeryTimeZone(): string {
  return process.env.BAKERY_TZ ?? 'Europe/London';
}

interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function partsInZone(date: Date, timeZone: string): ZonedParts {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);

  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    // Some ICU builds render midnight as 24.
    hour: get('hour') % 24,
    minute: get('minute'),
    second: get('second'),
  };
}

/** Wall-clock time (HH:MM:SS) of an instant in a given IANA zone. */
export function timeOfDayInZone(iso: string, timeZone = bakeryTimeZone()): string {
  const p = partsInZone(new Date(iso), timeZone);
  return `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}:${String(
    p.second
  ).padStart(2, '0')}`;
}

/**
 * Converts a bakery-local date + wall time into a UTC ISO timestamp.
 *
 * The offset is resolved iteratively because the zone offset at the target
 * instant is not known until the instant is known (DST boundaries).
 */
export function zonedDateTimeToUtcIso(
  date: string,
  time: string,
  timeZone = bakeryTimeZone()
): string {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute, second = 0] = time.split(':').map(Number);
  const desired = Date.UTC(year, month - 1, day, hour, minute, second);

  let guess = desired;

  for (let i = 0; i < 3; i += 1) {
    const p = partsInZone(new Date(guess), timeZone);
    const rendered = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    const delta = desired - rendered;
    if (delta === 0) break;
    guess += delta;
  }

  return new Date(guess).toISOString();
}
