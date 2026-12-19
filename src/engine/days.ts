/** A calendar day as text, such as '2027-01-12'. Never a moment in time, so a time zone cannot shift an infusion by a day. */
export type Day = string;

const DAY_MS = 86_400_000;
const noon = (day: Day): number => Date.parse(`${day}T12:00:00Z`);
const pad = (n: number): string => String(n).padStart(2, '0');

export const addDays = (day: Day, n: number): Day => new Date(noon(day) + n * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (from: Day, to: Day): number => Math.round((noon(to) - noon(from)) / DAY_MS);
export const isDay = (x: unknown): x is Day => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(noon(x)) && addDays(x, 0) === x;

/** The calendar day on this device's clock. */
export const dayOf = (now: Date): Day => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

const writer =
  (options: Intl.DateTimeFormatOptions) =>
  (day: Day, locale = 'en-US') =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(noon(day));

export const weekday = writer({ weekday: 'long' });
export const shortWeekday = writer({ weekday: 'short' });
export const monthDay = writer({ month: 'long', day: 'numeric' });
export const shortDate = writer({ month: 'short', day: 'numeric' });
export const fullDate = writer({ weekday: 'long', month: 'long', day: 'numeric' });
