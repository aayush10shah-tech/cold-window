import { dayOf, type Day } from './engine/days';
import { coldLine, type ColdLine } from './engine/line';
import { outlook, type Outlook } from './engine/outlook';
import { cycleOn, upcoming, type Plan } from './engine/plan';
import type { Saved } from './store';

export const SCREENS = ['today', 'things', 'cycles', 'card', 'notes', 'how', 'setup'] as const;
export type Screen = (typeof SCREENS)[number];

/** Everything a screen needs, worked out from what was saved and from the clock. */
export interface View {
  saved: Saved;
  plan: Plan;
  now: Date;
  today: Day;
  /** The cycle of today. Before the first infusion it is the coming one. */
  outlook: Outlook;
  /** The cycle after the next infusion. */
  next: Outlook;
  cold: ColdLine;
  change: (saved: Saved) => void;
  href: (screen: Screen) => string;
}

export function makeView(saved: Saved, plan: Plan, now: Date, change: View['change'], href: View['href']): View {
  const today = dayOf(now);
  const next = outlook(plan, saved.notes, upcoming(plan));
  const cycle = cycleOn(plan, today);
  return { saved, plan, now, today, next, outlook: cycle ? outlook(plan, saved.notes, cycle, today) : next, cold: coldLine(saved.outings, saved.line), change, href };
}
