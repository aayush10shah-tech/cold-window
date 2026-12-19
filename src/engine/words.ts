import { addDays, daysBetween, fullDate, weekday, type Day } from './days';
import type { Outlook } from './outlook';

export interface Headline {
  title: string;
  detail: string;
  /** Whether today is inside the cold window. */
  inside: boolean;
}

const days = (n: number): string => (n === 1 ? '1 day' : `${n} days`);

/** What the notes add to the care team's days, in one sentence. Empty when they add nothing. */
function beyond(o: Outlook): string {
  const on = (i: number) => fullDate(addDays(o.cycle.start, i));
  const basis = o.learnedFrom > 0 ? 'Going by your notes' : 'Going by what hospitals publish';
  if (o.likelyUntil > o.teamUntil) {
    const maybe = o.maybeUntil > o.likelyUntil ? `, and maybe until ${on(o.maybeUntil)}` : '';
    return `${basis}, cold will likely still bother you until ${on(o.likelyUntil)}${maybe}.`;
  }
  return o.maybeUntil > o.teamUntil ? `${basis}, cold may still bother you until ${on(o.maybeUntil)}.` : '';
}

/** The sentence at the top of the Today screen. */
export function headline(o: Outlook, today: Day): Headline {
  const index = daysBetween(o.cycle.start, today);
  const team = days(o.teamUntil);
  const until = fullDate(addDays(o.cycle.start, o.teamUntil));
  const next = `Next infusion: ${fullDate(o.cycle.end)}.`;
  if (index < 0) {
    return {
      title: `Infusion ${o.cycle.number} is on ${fullDate(o.cycle.start)}.`,
      detail: 'Cold can start to bother you within hours of it. The window below shows the days after it.',
      inside: false,
    };
  }
  if (index === 0)
    return {
      title: 'Infusion day. Cold can start to bother you within hours.',
      detail: `Your care team said to avoid cold for ${team}, until ${until}. ${beyond(o)}`.trim(),
      inside: true,
    };
  const frost = o.days[index]?.frost ?? 'clear';
  if (frost === 'team') {
    const end = index === o.teamUntil ? 'They end today.' : `They end on ${weekday(addDays(o.cycle.start, o.teamUntil))}.`;
    return { title: `Day ${index} of the ${team} your care team gave you.`, detail: `${end} ${beyond(o)}`.trim(), inside: true };
  }
  if (frost === 'likely') return { title: `Day ${index}. Cold will likely still bother you.`, detail: `The ${team} from your care team are over. ${beyond(o)}`, inside: true };
  if (frost === 'maybe') return { title: `Day ${index}. Cold may still bother you.`, detail: `${beyond(o)} ${next}`, inside: true };
  return { title: `Day ${index}. Cold has probably let go.`, detail: `If it still bothers you, write it down and the window will change. ${next}`, inside: false };
}

export const BOTHER_WORDS = ['No', 'A little', 'A lot'] as const;
export const TRIGGER_WORDS = { air: 'Cold air', touch: 'Something I touched', drink: 'Something I drank or ate', water: 'Cold water' } as const;
export const FROST_WORDS = { team: 'your care team’s days', likely: 'likely', maybe: 'maybe', clear: 'probably not' } as const;
