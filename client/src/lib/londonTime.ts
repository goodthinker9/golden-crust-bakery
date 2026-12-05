const LONDON_TIME_ZONE = 'Europe/London';

export interface ZonedTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

const londonPartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: LONDON_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function getLondonTimeParts(date: Date): ZonedTimeParts {
  const parts = londonPartsFormatter.formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => {
    const part = parts.find((entry) => entry.type === type);
    if (!part) throw new Error(`Missing ${type} in London time`);
    return Number(part.value);
  };

  return {
    year: value('year'),
    month: value('month'),
    day: value('day'),
    hour: value('hour'),
    minute: value('minute'),
  };
}

export function londonDateAtTime(hour: number, minute: number, date = new Date()): Date {
  const current = getLondonTimeParts(date);
  const targetAsUtc = Date.UTC(current.year, current.month - 1, current.day, hour, minute);
  let timestamp = targetAsUtc;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const represented = getLondonTimeParts(new Date(timestamp));
    const representedAsUtc = Date.UTC(
      represented.year,
      represented.month - 1,
      represented.day,
      represented.hour,
      represented.minute
    );
    const adjustment = targetAsUtc - representedAsUtc;
    if (adjustment === 0) break;
    timestamp += adjustment;
  }

  return new Date(timestamp);
}

export function formatLondonTime(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: LONDON_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function isLondonTimeOpen(opensAt: string, closesAt: string, date = new Date()): boolean {
  const { hour, minute } = getLondonTimeParts(date);
  const nowMinutes = hour * 60 + minute;
  const [openHour, openMinute] = opensAt.split(':').map(Number);
  const [closeHour, closeMinute] = closesAt.split(':').map(Number);
  const openMinutes = openHour * 60 + openMinute;
  const closeMinutes = closeHour * 60 + closeMinute;

  return closeMinutes <= openMinutes
    ? nowMinutes >= openMinutes || nowMinutes < closeMinutes
    : nowMinutes >= openMinutes && nowMinutes < closeMinutes;
}
