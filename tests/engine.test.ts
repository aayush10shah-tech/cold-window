import { describe, expect, it } from 'vitest';
import { addDays, dayOf, daysBetween, fullDate, isDay } from '../src/engine/days';
import { coldLine, type Outing } from '../src/engine/line';
import { below, chances, outlook, seen, type Seen } from '../src/engine/outlook';
import { cycleOn, cycles, upcoming, type Bother, type Note, type Plan } from '../src/engine/plan';
import { SAMPLE, SAMPLE_NOW } from '../src/engine/sample';
import { headline } from '../src/engine/words';

const plan = (over: Partial<Plan> = {}): Plan => ({
  name: '',
  infusions: ['2027-01-04'],
  firstCycle: 1,
  next: '2027-01-18',
  every: 14,
  teamDays: 5,
  lowCounts: null,
  place: null,
  unit: 'F',
  ...over,
});
const notes = (start: string, ...bother: (Bother | null)[]): Note[] => bother.flatMap((b, i) => (b === null ? [] : [{ day: addDays(start, i), bother: b, triggers: [] }]));
const lasted = (...days: number[]): Seen[] => days.map((last, i) => ({ cycle: i + 1, last, clear: last + 1 }));
const lastLikely = (history: Seen[], cycle: number) => chances(history, cycle, 21).filter((c) => c >= 0.5).length - 1;

describe('days', () => {
  it('counts across months, leap days and clock changes', () => {
    expect(addDays('2027-12-31', 1)).toBe('2028-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(daysBetween('2027-03-13', '2027-03-15')).toBe(2);
    expect(daysBetween('2027-01-18', '2027-01-04')).toBe(-14);
  });
  it('knows real days from text that looks like one', () => {
    expect([isDay('2027-02-28'), isDay('2027-02-30'), isDay('2027-13-01'), isDay('27-1-1'), isDay(5)]).toEqual([true, false, false, false, false]);
  });
  it('uses the calendar of the device and writes dates out', () => {
    expect(dayOf(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
    expect(fullDate('2027-01-05')).toBe('Tuesday, January 5');
  });
});

describe('cycles', () => {
  const p = plan({ infusions: ['2027-01-04', '2027-01-18'], firstCycle: 3, next: '2027-02-08', every: 21 });
  it('numbers them from the first one that was entered, and follows delays', () => {
    expect(cycles(p)).toEqual([
      { number: 3, start: '2027-01-04', end: '2027-01-18' },
      { number: 4, start: '2027-01-18', end: '2027-02-08' },
    ]);
    expect(upcoming(p)).toEqual({ number: 5, start: '2027-02-08', end: '2027-03-01' });
  });
  it('finds the cycle of a day', () => {
    expect(cycleOn(p, '2027-01-03')).toBeNull();
    expect(cycleOn(p, '2027-01-17')?.number).toBe(3);
    expect(cycleOn(p, '2027-01-18')?.number).toBe(4);
  });
});

describe('what the notes say about a cycle', () => {
  const cycle = { number: 2, start: '2027-01-04', end: '2027-01-18' };
  it('takes the last bad day and the first good day after it', () => {
    expect(seen(cycle, notes('2027-01-04', 1, 2, 2, 1, 0, 0))).toEqual({ cycle: 2, last: 3, clear: 4 });
  });
  it('a bad day after a good one counts', () => {
    expect(seen(cycle, notes('2027-01-04', 2, 0, 1, null, null, 0))).toEqual({ cycle: 2, last: 2, clear: 5 });
  });
  it('still bad at the last note means the end is not known', () => {
    expect(seen(cycle, notes('2027-01-04', 2, 2))).toEqual({ cycle: 2, last: 1, clear: null });
  });
  it('ignores notes of other cycles', () => {
    expect(seen(cycle, notes('2027-01-01', 2, 2))).toBeNull();
  });
});

describe('the outlook', () => {
  it('uses a correct bell curve', () => {
    expect(below(0)).toBeCloseTo(0.5, 6);
    expect(below(1.96)).toBeCloseTo(0.975, 4);
    expect(below(-1)).toBeCloseTo(0.158655, 5);
  });
  it('starts from a wide guess: about 3 days in cycle 1, longer later', () => {
    expect([2, 3]).toContain(lastLikely([], 1));
    expect(lastLikely([], 8)).toBe(4);
    expect(chances([], 8, 14)[10]).toBeGreaterThan(0.1);
  });
  it('chances never rise from one day to the next, and start at certain', () => {
    for (const history of [[], lasted(2, 3, 5), lasted(9, 2, 7), [{ cycle: 1, last: 13, clear: null }]]) {
      const all = chances(history, 4, 14);
      expect(all[0]).toBeCloseTo(1, 12);
      all.slice(1).forEach((c, i) => expect(c).toBeLessThanOrEqual((all[i] ?? 0) + 1e-12));
    }
  });
  it('follows the person: longer for one, shorter for another', () => {
    expect(lastLikely(lasted(2, 3, 5, 6, 8), 6)).toBe(7);
    expect(lastLikely(lasted(1, 1, 2, 1, 2), 6)).toBe(2);
  });
  it('gets surer with every cycle of steady notes', () => {
    // How many times longer the late guess is than the early one.
    const unsure = (history: Seen[]) => {
      const all = chances(history, 6, 60);
      return all.filter((c) => c > 0.1).length / all.filter((c) => c > 0.9).length;
    };
    expect(unsure(lasted(4, 4, 4, 4, 4))).toBeLessThan(unsure(lasted(4)));
    expect(unsure(lasted(4))).toBeLessThan(unsure([]));
  });
  it('today counts: a bad day 6 keeps day 6, a good day 7 ends the window', () => {
    const history = lasted(2, 3, 4);
    const still = chances([...history, { cycle: 4, last: 6, clear: null }], 4, 14);
    expect(still[6]).toBeCloseTo(1, 12);
    expect(still[7]).toBeGreaterThan(chances(history, 4, 14)[7] ?? 1);
    const gone = chances([...history, { cycle: 4, last: 6, clear: 7 }], 4, 14);
    expect(gone.slice(7)).toEqual(new Array(7).fill(0));
  });
  it('never makes the window shorter than the care team said', () => {
    const p = plan();
    const good = outlook(p, notes('2027-01-04', 0, 0, 0), cycles(p)[0]!);
    expect(good.days.slice(0, 6).map((d) => d.frost)).toEqual(new Array(6).fill('team'));
    expect([good.teamUntil, good.likelyUntil, good.maybeUntil]).toEqual([5, 5, 5]);
  });
  it('grows when the next infusion is late, and ends at the next infusion', () => {
    const p = plan();
    expect(outlook(p, [], cycles(p)[0]!).days).toHaveLength(14);
    expect(outlook(p, [], cycles(p)[0]!, '2027-01-20').days).toHaveLength(17);
  });
  it('marks the low-count days the care team named', () => {
    const p = plan({ lowCounts: [7, 12] });
    expect(
      outlook(p, [], cycles(p)[0]!)
        .days.filter((d) => d.lowCounts)
        .map((d) => d.index),
    ).toEqual([7, 8, 9, 10, 11, 12]);
  });
});

describe('the cold line', () => {
  const out = (feels: number, bothered: boolean, i = 0): Outing => ({ at: `2027-01-0${i + 1}T09`, feels, bothered });
  it('starts where wind chill starts', () => expect(coldLine([], null)).toEqual({ line: 50, raisedBy: null, suggestion: null }));
  it('rises by itself when warmer air bothers', () => {
    expect(coldLine([out(57, true)], null)).toMatchObject({ line: 60, raisedBy: { feels: 57 } });
    expect(coldLine([out(57, true)], 65)).toMatchObject({ line: 65, raisedBy: null });
  });
  it('only asks before it drops, and only after three good outings', () => {
    const two = [out(30, false), out(31, false, 1)];
    expect(coldLine(two, null)).toEqual({ line: 50, raisedBy: null, suggestion: null });
    expect(coldLine([...two, out(34, false, 2)], null)).toEqual({ line: 50, raisedBy: null, suggestion: 35 });
  });
  it('never suggests a line below air that bothered', () => {
    expect(coldLine([out(10, false), out(11, false, 1), out(12, false, 2), out(38, true, 3)], null).suggestion).toBe(40);
  });
});

describe('the example', () => {
  const p = SAMPLE.plan;
  const today = dayOf(SAMPLE_NOW);
  const o = outlook(p, SAMPLE.notes, cycleOn(p, today)!, today);
  it('shows the window running past the care team’s five days into the coldest week', () => {
    expect(headline(o, today)).toEqual({
      title: 'Day 4 of the 5 days your care team gave you.',
      detail: 'They end on Saturday. Going by your notes, cold will likely still bother you until Monday, January 19, and maybe until Friday, January 23.',
      inside: true,
    });
  });
  it('asks before it lowers the line', () => expect(coldLine(SAMPLE.outings, SAMPLE.line)).toEqual({ line: 50, raisedBy: null, suggestion: 40 }));
});

describe('the sentence of the day', () => {
  const p = plan();
  const say = (day: string, list: Note[] = []) => headline(outlook(p, list, cycles(p)[0]!, day), day);
  it('covers every stage of a cycle', () => {
    expect(headline(outlook(p, [], upcoming(p)), '2027-01-10').title).toBe('Infusion 2 is on Monday, January 18.');
    expect(say('2027-01-04').title).toBe('Infusion day. Cold can start to bother you within hours.');
    expect(say('2027-01-09').detail).toMatch(/^They end today\. Going by what hospitals publish, cold may still bother you/);
    expect(say('2027-01-10').title).toBe('Day 6. Cold may still bother you.');
    expect(say('2027-01-11', notes('2027-01-04', 2, 2, 2, 2, 2, 2, 2, 2)).title).toBe('Day 7. Cold will likely still bother you.');
    expect(say('2027-01-16')).toMatchObject({ title: 'Day 12. Cold has probably let go.', inside: false });
  });
});
