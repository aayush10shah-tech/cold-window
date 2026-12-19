import { addDays, daysBetween, isDay, type Day } from './days';
import { frame, LIKELY, type Outlook } from './outlook';
import type { Cycle, Place, Plan } from './plan';

/** What a helper needs to know, and nothing else: no notes, no history. */
export interface Shared {
  name: string;
  cycle: Cycle;
  teamDays: number;
  likelyUntil: number;
  maybeUntil: number;
  line: number;
  place: Place | null;
  unit: 'F' | 'C';
}

const toText = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
const toBytes = (text: string): Uint8Array => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

/** Packs the plan into the part of a link after the #. Browsers never send that part to a server. */
export function pack(plan: Plan, o: Outlook, line: number): string {
  const { place } = plan;
  const list = [
    1,
    plan.name,
    o.cycle.number,
    o.cycle.start,
    o.cycle.end,
    o.teamUntil,
    o.likelyUntil,
    o.maybeUntil,
    line,
    plan.unit,
    ...(place ? [place.name, place.lat, place.lon] : []),
  ];
  return toText(new TextEncoder().encode(JSON.stringify(list)));
}

const whole = (x: unknown, low: number, high: number): x is number => Number.isInteger(x) && (x as number) >= low && (x as number) <= high;
const degrees = (x: unknown, limit: number): x is number => typeof x === 'number' && Math.abs(x) <= limit;

function readPlace(name: unknown, lat: unknown, lon: unknown): Place | null {
  return typeof name === 'string' && degrees(lat, 90) && degrees(lon, 180) ? { name: name.slice(0, 80), lat, lon } : null;
}

/** Reads a shared link. Anything that does not fit gives null. */
export function unpack(text: string): Shared | null {
  try {
    const list: unknown = JSON.parse(new TextDecoder().decode(toBytes(text)));
    if (!Array.isArray(list) || list[0] !== 1) return null;
    const [, name, number, start, end, teamDays, likelyUntil, maybeUntil, line, unit, ...place] = list as unknown[];
    if (typeof name !== 'string' || !whole(number, 1, 99) || !isDay(start) || !isDay(end)) return null;
    const length = daysBetween(start, end);
    if (!whole(length, 1, 60) || !whole(teamDays, 0, length) || !whole(likelyUntil, teamDays, length) || !whole(maybeUntil, likelyUntil, length)) return null;
    if (!whole(line, -60, 100) || (unit !== 'F' && unit !== 'C')) return null;
    return { name: name.slice(0, 40), cycle: { number, start, end }, teamDays, likelyUntil, maybeUntil, line, unit, place: readPlace(place[0], place[1], place[2]) };
  } catch {
    return null;
  }
}

/** The helper sees the same window, without the chances behind it. */
export function sharedOutlook(s: Shared): Outlook {
  const length = daysBetween(s.cycle.start, s.cycle.end);
  const byDay = Array.from({ length }, (_, i) => (i <= s.likelyUntil ? LIKELY : i <= s.maybeUntil ? 0.3 : 0));
  return frame({ teamDays: s.teamDays, lowCounts: null }, s.cycle, byDay, [], 1);
}

export const helperUntil = (s: Shared): Day => addDays(s.cycle.start, s.maybeUntil);
