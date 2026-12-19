import { addDays, daysBetween, isDay, type Day } from './engine/days';
import type { Outing } from './engine/line';
import type { Note, Place, Plan, Trigger } from './engine/plan';
import type { Forecast } from './engine/weather';

/** Everything the app remembers. It stays in this browser. */
export interface Saved {
  plan: Plan | null;
  notes: Note[];
  outings: Outing[];
  /** The cold line the person chose, in °F, or null for the starting line. */
  line: number | null;
  /** Ticked preparation tasks, as 'infusion day:task'. */
  done: string[];
  forecast: Forecast | null;
}

const KEY = 'cold-window';
export const EMPTY: Saved = { plan: null, notes: [], outings: [], line: null, done: [], forecast: null };

/** Smallest and largest value of each setting, for the setup screen and for files that are opened. */
export const LIMITS = { every: [7, 42], teamDays: [1, 14], cycle: [1, 40] } as const;

type Raw = Record<string, unknown>;
const isRecord = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x);
const whole = (x: unknown, [low, high]: readonly [number, number]): x is number => Number.isInteger(x) && (x as number) >= low && (x as number) <= high;
const real = (x: unknown, limit: number): x is number => typeof x === 'number' && Math.abs(x) <= limit;
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const keep = <T>(x: unknown, read: (item: unknown) => T | null): T[] =>
  list(x)
    .map(read)
    .filter((item): item is NonNullable<typeof item> => item !== null);

function readPlace(x: unknown): Place | null {
  return isRecord(x) && typeof x.name === 'string' && real(x.lat, 90) && real(x.lon, 180) ? { name: x.name.slice(0, 80), lat: x.lat, lon: x.lon } : null;
}

function readPlan(x: unknown): Plan | null {
  if (!isRecord(x) || typeof x.name !== 'string' || !Array.isArray(x.infusions) || !x.infusions.every(isDay)) return null;
  const { firstCycle, next, every, teamDays, unit } = x;
  const infusions = [...new Set(x.infusions as Day[])].sort((a, b) => a.localeCompare(b));
  if (!whole(firstCycle, LIMITS.cycle) || !isDay(next) || !whole(every, LIMITS.every) || !whole(teamDays, LIMITS.teamDays)) return null;
  if ((infusions.at(-1) ?? '') >= next || (unit !== 'F' && unit !== 'C')) return null;
  const [from, to] = list(x.lowCounts);
  const lowCounts: Plan['lowCounts'] = whole(from, [0, 42]) && whole(to, [from, 42]) ? [from, to] : null;
  return { name: x.name.slice(0, 40), infusions, firstCycle, next, every, teamDays, lowCounts, place: readPlace(x.place), unit };
}

const TRIGGERS: readonly Trigger[] = ['air', 'touch', 'drink', 'water'];

function readNote(x: unknown): Note | null {
  if (!isRecord(x) || !isDay(x.day) || (x.bother !== 0 && x.bother !== 1 && x.bother !== 2)) return null;
  const triggers = list(x.triggers);
  return { day: x.day, bother: x.bother, triggers: TRIGGERS.filter((t) => triggers.includes(t)) };
}

function readOuting(x: unknown): Outing | null {
  if (!isRecord(x) || typeof x.at !== 'string' || !/T([01]\d|2[0-3])$/.test(x.at) || !isDay(x.at.slice(0, 10))) return null;
  return real(x.feels, 150) && typeof x.bothered === 'boolean' ? { at: x.at, feels: x.feels, bothered: x.bothered } : null;
}

function readSavedForecast(x: unknown): Forecast | null {
  if (!isRecord(x) || !isDay(x.start) || typeof x.got !== 'number') return null;
  const place = readPlace(x.place);
  const lists = [x.temp, x.wind, x.code].map(list);
  const length = lists[0]?.length ?? 0;
  const good = length > 0 && length <= 24 * 60 && lists.every((l) => l.length === length && l.every((n) => real(n, 500)));
  const [temp, wind, code] = lists as number[][];
  return place && good && temp && wind && code ? { place, got: x.got, start: x.start, temp, wind, code } : null;
}

/** Reads a saved copy field by field. Null when it is not one of ours. */
export function readSaved(text: string): Saved | null {
  try {
    const x: unknown = JSON.parse(text);
    if (!isRecord(x) || !('plan' in x) || !Array.isArray(x.notes)) return null;
    const plan = readPlan(x.plan);
    if (x.plan !== null && !plan) return null;
    return {
      plan,
      notes: keep(x.notes, readNote).slice(-2000),
      outings: keep(x.outings, readOuting).slice(-2000),
      line: whole(x.line, [-60, 100]) ? x.line : null,
      done: list(x.done)
        .filter((d): d is string => typeof d === 'string')
        .slice(-200),
      forecast: readSavedForecast(x.forecast),
    };
  } catch {
    return null;
  }
}

export function load(): Saved {
  try {
    return readSaved(localStorage.getItem(KEY) ?? '') ?? EMPTY;
  } catch {
    return EMPTY; // storage is blocked: the app still works, it just forgets
  }
}

/** Returns false when the browser refuses to store anything, so the screen can say so. */
export function save(saved: Saved): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

/** The copy a person can keep. The weather is left out: it can be fetched again. */
export const copyOf = (saved: Saved): string => JSON.stringify({ app: 'Cold Window', ...saved, forecast: undefined }, null, 1);

export const withNote = (saved: Saved, note: Note): Saved => ({
  ...saved,
  notes: [...saved.notes.filter((n) => n.day !== note.day), note].sort((a, b) => a.day.localeCompare(b.day)),
});

export const withOuting = (saved: Saved, outing: Outing): Saved => ({
  ...saved,
  outings: [...saved.outings.filter((o) => o.at !== outing.at), outing].sort((a, b) => a.at.localeCompare(b.at)),
});

/** The planned infusion took place on this day. The one after it is planned from here. */
export const infusionDone = (plan: Plan, day: Day): Plan => ({ ...plan, infusions: [...plan.infusions, day], next: addDays(day, plan.every) });

/** Days that make sense for a moved infusion: after the last one, and not years away. */
export function canMoveTo(plan: Plan, day: string): boolean {
  if (!isDay(day)) return false;
  const last = plan.infusions.at(-1);
  return last === undefined || (daysBetween(last, day) >= 1 && daysBetween(last, day) <= 120);
}
