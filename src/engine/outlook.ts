import { addDays, daysBetween, type Day } from './days';
import type { Cycle, Note, Plan } from './plan';
import { cycles } from './plan';

/** What the notes of one cycle say: cold still bothered on day `last`, and no longer on day `clear` (null: not seen yet). */
export interface Seen {
  cycle: number;
  last: number;
  clear: number | null;
}

export function seen(cycle: Cycle, notes: readonly Note[]): Seen | null {
  const own = notes.filter((n) => n.day >= cycle.start && n.day < cycle.end).map((n) => ({ day: daysBetween(cycle.start, n.day), bother: n.bother }));
  if (own.length === 0) return null;
  const last = Math.max(0, ...own.filter((n) => n.bother > 0).map((n) => n.day));
  const after = own.filter((n) => n.bother === 0 && n.day > last).map((n) => n.day);
  return { cycle: cycle.number, last, clear: after.length > 0 ? Math.min(...after) : null };
}

/** Share of a bell curve that lies below x (Abramowitz and Stegun 26.2.17, error under 1e-7). */
export function below(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const tail = 0.3989422804 * Math.exp((-x * x) / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x > 0 ? 1 - tail : tail;
}

/*
 * The model: how many days does cold bother someone after one infusion?
 *
 * Every length from half a day to 45 days gets a weight, the belief. It starts wide, from what hospitals publish:
 * a day or two in the first cycles, the worst around day 3. Then, cycle by cycle:
 *
 * 1. The belief moves on to the next cycle. The length may wander a little, so it gets wider. From the first
 *    cycle to the second it also grows, because later cycles were about twice as severe in the N08CB trial.
 * 2. The notes of that cycle sharpen it: lengths that explain the notes gain weight, the others lose it.
 *
 * So the latest cycles count most. People differ in how much their cycles scatter and how far the length wanders.
 * Six kinds of people are tried side by side, and those that foresaw the notes better get more say.
 * This is known as a Bayesian filter. docs/VALIDATION.md shows how it was tested.
 */
const STEPS = 72;
const [SHORTEST, LONGEST] = [Math.log(0.6), Math.log(45)];
/** Lengths are compared by ratio, so the scale holds their logarithms. */
const LENGTHS = Array.from({ length: STEPS }, (_, i) => SHORTEST + ((LONGEST - SHORTEST) * i) / (STEPS - 1));
const START = { length: Math.log(3), width: 0.5 };
const GROWS_AFTER_FIRST = 0.3;
const SCATTER = [0.15, 0.3, 0.5].map((width, i) => ({ width, weight: [0.4, 0.35, 0.25][i] ?? 0 }));
const WANDER = [0.1, 0.25];

type Belief = number[];
const hump = (x: number, width: number): number => Math.exp(-((x / width) ** 2) / 2);
const total = (values: readonly number[]): number => values.reduce((sum, v) => sum + v, 0);
const share = (values: readonly number[]): Belief => values.map((v) => v / total(values));

const moves = new Map<string, number[][]>();
/** How the weight of each length spreads to the lengths around it from one cycle to the next. */
function move(belief: Belief, grow: number, width: number): Belief {
  const key = `${grow} ${width}`;
  const spread = moves.get(key) ?? LENGTHS.map((from) => share(LENGTHS.map((to) => hump(to - from - grow, width))));
  moves.set(key, spread);
  const next = new Array<number>(STEPS).fill(0);
  belief.forEach((weight, from) => spread[from]?.forEach((part, to) => (next[to] = (next[to] ?? 0) + weight * part)));
  return next;
}

/** Chance that cold still bothers after this many days, if the usual length is known. */
const lasts = (day: number, length: number, scatter: number): number => (day <= 0 ? 1 : 1 - below((Math.log(day) - length) / scatter));

/** Chance of exactly these notes: still bothered on day `last`, fine on day `clear`. */
const explains = (s: Pick<Seen, 'last' | 'clear'>, length: number, scatter: number): number =>
  Math.max(1e-9, lasts(s.last, length, scatter) - (s.clear === null ? 0 : lasts(s.clear, length, scatter)));

/** Chance that cold still bothers on each day of a cycle (day 0 is the infusion), going by the notes of every cycle so far. */
export function chances(history: readonly Seen[], cycle: number, days: number): number[] {
  const own = history.find((h) => h.cycle === cycle) ?? { last: 0, clear: null };
  const sums = new Array<number>(days).fill(0);
  let all = 0;
  for (const scatter of SCATTER) {
    for (const wander of WANDER) {
      let say = scatter.weight;
      let belief = share(LENGTHS.map((x) => hump(x - START.length, START.width)));
      for (let c = 1; c <= cycle; c++) {
        if (c > 1) belief = c === 2 ? move(belief, GROWS_AFTER_FIRST, Math.max(wander, 0.3)) : move(belief, 0, wander);
        const notes = history.find((h) => h.cycle === c);
        if (!notes) continue;
        const weighed = belief.map((weight, i) => weight * explains(notes, LENGTHS[i] ?? 0, scatter.width));
        say *= total(weighed);
        belief = share(weighed);
      }
      belief.forEach((weight, i) => {
        const length = LENGTHS[i] ?? 0;
        const gone = own.clear === null ? 0 : lasts(own.clear, length, scatter.width);
        const open = explains(own, length, scatter.width);
        for (let day = 0; day < days; day++) {
          const still = day <= own.last ? 1 : Math.min(1, Math.max(0, lasts(day, length, scatter.width) - gone) / open);
          sums[day] = (sums[day] ?? 0) + say * weight * still;
        }
      });
      all += say;
    }
  }
  return sums.map((s) => s / all);
}

/** team: inside the days the care team named. The rest goes by the notes: at least an even chance, at least 1 in 10, or less. */
export type Frost = 'team' | 'likely' | 'maybe' | 'clear';
export const LIKELY = 0.5;
export const MAYBE = 0.1;

export interface PaneDay {
  day: Day;
  index: number;
  frost: Frost;
  chance: number;
  note: Note | null;
  lowCounts: boolean;
}

export interface Outlook {
  cycle: Cycle;
  days: PaneDay[];
  /** Last day inside the care team's days. */
  teamUntil: number;
  /** Last day that cold is likely to bother, and the last day that it may. Never earlier than the care team's days. */
  likelyUntil: number;
  maybeUntil: number;
  /** How many cycles have notes. With none, the outlook is only the starting guess. */
  learnedFrom: number;
}

const lastIndex = (values: readonly number[], limit: number): number => values.reduce((last, v, i) => (v >= limit ? i : last), 0);

/** Puts the chances and the care team's days together. The notes can make the window longer, never shorter than the care team said. */
export function frame(plan: Pick<Plan, 'teamDays' | 'lowCounts'>, cycle: Cycle, byDay: readonly number[], notes: readonly Note[] = [], learnedFrom = 0): Outlook {
  const end = byDay.length - 1;
  const teamUntil = Math.min(plan.teamDays, end);
  const likelyUntil = Math.max(teamUntil, lastIndex(byDay, LIKELY));
  const maybeUntil = Math.max(likelyUntil, lastIndex(byDay, MAYBE));
  const frostOn = (i: number): Frost => {
    if (i <= teamUntil) return 'team';
    if (i <= likelyUntil) return 'likely';
    return i <= maybeUntil ? 'maybe' : 'clear';
  };
  const days = byDay.map((chance, index): PaneDay => {
    const day = addDays(cycle.start, index);
    const lowCounts = plan.lowCounts !== null && index >= plan.lowCounts[0] && index <= plan.lowCounts[1];
    return { day, index, chance, frost: frostOn(index), note: notes.find((n) => n.day === day) ?? null, lowCounts };
  });
  return { cycle, days, teamUntil, likelyUntil, maybeUntil, learnedFrom };
}

/** The outlook for one cycle. The latest cycle grows until `today` when the next infusion is late. */
export function outlook(plan: Plan, notes: readonly Note[], cycle: Cycle, today: Day = cycle.start): Outlook {
  const planned = Math.max(1, daysBetween(cycle.start, cycle.end));
  const late = cycle.end === plan.next ? daysBetween(cycle.start, today) + 1 : 0;
  const length = Math.min(60, Math.max(planned, late));
  const stretched = { ...cycle, end: addDays(cycle.start, length) };
  const history = cycles(plan)
    .filter((c) => c.number <= cycle.number)
    .map((c) => seen(c.number === cycle.number ? stretched : c, notes))
    .filter((s): s is Seen => s !== null);
  return frame(plan, stretched, chances(history, cycle.number, length), notes, history.length);
}
