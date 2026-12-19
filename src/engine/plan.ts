import { addDays, type Day } from './days';

export interface Place {
  name: string;
  /** Rounded to 0.1 degrees (about 7 miles) before it is stored or sent to the weather service. */
  lat: number;
  lon: number;
}

export interface Plan {
  /** Printed on the fridge card. May be empty. */
  name: string;
  /** Infusions that have happened, oldest first. */
  infusions: Day[];
  /** Cycle number of the first one in the list: someone may start using the app at cycle 4. */
  firstCycle: number;
  /** The next planned infusion. */
  next: Day;
  /** Days from one infusion to the next. */
  every: number;
  /** How many days after an infusion the care team said to avoid cold. */
  teamDays: number;
  /** First and last day of the cycle that the care team named as low-count days. */
  lowCounts: [number, number] | null;
  place: Place | null;
  unit: 'F' | 'C';
}

export interface Cycle {
  number: number;
  /** The infusion. This is day 0. */
  start: Day;
  /** The day of the infusion after it. */
  end: Day;
}

export type Bother = 0 | 1 | 2;
export type Trigger = 'air' | 'touch' | 'drink' | 'water';

/** One answer to "Did cold bother you today?": 0 no, 1 a little, 2 a lot. */
export interface Note {
  day: Day;
  bother: Bother;
  triggers: Trigger[];
}

/** Every cycle that has started, oldest first. */
export const cycles = (plan: Plan): Cycle[] => plan.infusions.map((start, i) => ({ number: plan.firstCycle + i, start, end: plan.infusions[i + 1] ?? plan.next }));

/** The cycle that starts with the next planned infusion. */
export const upcoming = (plan: Plan): Cycle => ({
  number: plan.firstCycle + plan.infusions.length,
  start: plan.next,
  end: addDays(plan.next, plan.every),
});

/** The cycle a day belongs to, or null before the first infusion. */
export const cycleOn = (plan: Plan, day: Day): Cycle | null =>
  cycles(plan)
    .filter((c) => c.start <= day)
    .at(-1) ?? null;
