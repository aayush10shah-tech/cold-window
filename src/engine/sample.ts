import weather from '../data/minneapolis.json';
import { addDays, type Day } from './days';
import type { Outing } from './line';
import type { Note, Plan, Trigger } from './plan';
import type { Forecast } from './weather';

/** Friday morning, January 16, 2026: day 4 of Dana's sixth cycle. Dana is made up. The weather is what Minneapolis really had. */
export const SAMPLE_NOW = new Date(2026, 0, 16, 8, 10);

const PLACE = { name: 'Minneapolis, Minnesota', lat: 45, lon: -93.3 };

const plan: Plan = {
  name: 'Dana',
  infusions: ['2025-11-03', '2025-11-17', '2025-12-01', '2025-12-15', '2025-12-29', '2026-01-12'],
  firstCycle: 1,
  next: '2026-01-26',
  every: 14,
  teamDays: 5,
  lowCounts: null,
  place: PLACE,
  unit: 'F',
};

const note = (day: Day, bother: Note['bother'], ...triggers: Trigger[]): Note => ({ day, bother, triggers });

/** One finished cycle: a lot for the first days, then a little, then the first good day. */
const cycleNotes = (start: Day, bad: number, last: number): Note[] =>
  Array.from({ length: last + 2 }, (_, i) => {
    const day = addDays(start, i);
    if (i > last) return note(day, 0);
    if (i > bad) return note(day, 1, i % 2 ? 'air' : 'touch');
    return i % 2 ? note(day, 2, 'air', 'touch', 'drink') : note(day, 2, 'touch', 'drink');
  });

const notes: Note[] = [
  ...cycleNotes('2025-11-03', 1, 2),
  ...cycleNotes('2025-11-17', 1, 3),
  ...cycleNotes('2025-12-01', 3, 5),
  ...cycleNotes('2025-12-15', 3, 6),
  ...cycleNotes('2025-12-29', 4, 8),
  note('2026-01-12', 1, 'drink'),
  note('2026-01-13', 2, 'touch', 'drink'),
  note('2026-01-14', 2, 'air', 'touch'),
  note('2026-01-15', 2, 'air', 'drink'),
];

const outings: Outing[] = [
  { at: '2025-11-19T15', feels: 40, bothered: false },
  { at: '2025-12-03T14', feels: 39, bothered: false },
  { at: '2025-12-05T13', feels: 38, bothered: false },
  { at: '2025-12-17T09', feels: 27, bothered: true },
  { at: '2025-12-31T10', feels: 12, bothered: true },
  { at: '2026-01-14T13', feels: 4, bothered: true },
];

const forecast: Forecast = { place: PLACE, got: new Date(2026, 0, 16, 7, 0).getTime(), start: weather.start, temp: weather.temp, wind: weather.wind, code: weather.code };

export const SAMPLE = { plan, notes, outings, line: null, done: [] as string[], forecast };
