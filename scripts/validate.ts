/**
 * Tests the window on made-up patients whose real window is known, and the hours on last winter's real weather.
 * Writes docs/VALIDATION.md and the numbers that the app shows. Run: npm run validate
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { addDays } from '../src/engine/days';
import { dice } from '../src/engine/dice';
import { outlook } from '../src/engine/outlook';
import { cycles, type Bother, type Note, type Plan } from '../src/engine/plan';
import { daytime, feelsLike, warmest } from '../src/engine/weather';

const PEOPLE = 999;
const CYCLES = 12;
const EVERY = 14;
const FIRST = '2026-01-05';
const random = dice(2027);
const between = (low: number, high: number) => low + random() * (high - low);
const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());

/*
 * Three kinds of people. None of them follows the app's own formula.
 *  steady: each cycle adds a fixed number of days
 *  jump:   cycles 2 to 12 are twice as long as the first one, as severity was in the N08CB trial
 *  erratic: every cycle is drawn anew, with no pattern to learn
 */
function realWindow(kind: number): number[] {
  const start = between(1.5, 4.5);
  const slope = between(0, 0.6);
  const middle = between(2.5, 7);
  return Array.from({ length: CYCLES }, (_, i) => {
    const days = [start + slope * i, i === 0 ? start : 2 * start, middle * Math.exp(0.45 * normal())][kind] ?? start;
    const shaken = kind === 2 ? days : days + normal() * 0.15 * days;
    return Math.min(EVERY - 1, Math.max(0, Math.floor(shaken)));
  });
}

const infusions = Array.from({ length: CYCLES }, (_, i) => addDays(FIRST, i * EVERY));
const RULES = ['Five days for everyone', 'As long as last time', 'Cold Window: likely', 'Cold Window: likely or maybe'];
const tally = RULES.map((name) => ({ name, caught: 0, extra: 0 }));
const byKind = [0, 1, 2].map(() => ({ real: 0, five: 0, app: 0 }));
const groups = { likely: [0, 0], maybe: [0, 0], clear: [0, 0] } as Record<string, [number, number]>;
let badDays = 0;
let looked = 0;

for (let person = 0; person < PEOPLE; person++) {
  const kind = person % 3;
  const real = realWindow(kind);
  const notes: Note[] = [];
  real.forEach((last, c) => {
    const plan: Plan = {
      name: '',
      infusions: infusions.slice(0, c + 1),
      firstCycle: 1,
      next: addDays(FIRST, (c + 1) * EVERY),
      every: EVERY,
      teamDays: 5,
      lowCounts: null,
      place: null,
      unit: 'F',
    };
    if (c >= 2) {
      looked++;
      const o = outlook(plan, notes, cycles(plan)[c]!); // made on the infusion day, from earlier cycles only
      const before = notes.filter((n) => n.bother > 0 && n.day >= infusions[c - 1]! && n.day < infusions[c]!).at(-1)?.day;
      const lastTime = before ? (Date.parse(before) - Date.parse(infusions[c - 1]!)) / 86_400_000 : 0;
      const ends = [5, Math.max(5, lastTime), o.likelyUntil, o.maybeUntil];
      for (let day = 6; day < EVERY; day++) {
        const bad = day <= last;
        if (bad) badDays++;
        ends.forEach((end, i) => {
          if (day <= end) tally[i]![bad ? 'caught' : 'extra']++;
        });
        const group = groups[o.days[day]!.frost]!;
        group[0] += Number(bad);
        group[1]++;
        if (bad) {
          byKind[kind]!.real++;
          byKind[kind]!.app += Number(day <= o.maybeUntil);
        }
      }
    }
    for (let day = 0; day < EVERY; day++) {
      if (random() < 0.25) continue; // a forgotten note
      const bother: Bother = day > last ? 0 : day < last / 2 ? 2 : 1;
      notes.push({ day: addDays(infusions[c]!, day), bother, triggers: [] });
    }
  });
}

const rules = tally.map((t) => ({ name: t.name, caught: t.caught / badDays, extra: t.extra / looked }));
const rate = ([bad, all]: [number, number]) => bad / Math.max(1, all);
const calibration = { likely: rate(groups.likely!), maybe: rate(groups.maybe!), clear: rate(groups.clear!) };

const winter = JSON.parse(readFileSync('docs/data/winter-2025-26.json', 'utf8')) as { cities: { name: string; temp: number[]; wind: number[] }[] };
const perCity = winter.cities.map(({ name, temp, wind }) => {
  const days = Array.from({ length: temp.length / 24 }, (_, d) => {
    const hours = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      temp: temp[d * 24 + hour]!,
      wind: wind[d * 24 + hour]!,
      sky: 'clear' as const,
      feels: feelsLike(temp[d * 24 + hour]!, wind[d * 24 + hour]!),
    }));
    const best = warmest(daytime(hours))!;
    return { gain: best.feels - hours[8]!.feels, notAfternoon: best.from < 12 || best.from > 15 };
  });
  const mean = (f: (d: (typeof days)[number]) => number) => days.reduce((sum, d) => sum + f(d), 0) / days.length;
  return { name, days: days.length, gain: mean((d) => d.gain), notAfternoon: mean((d) => Number(d.notAfternoon)) };
});
const average = (f: (c: (typeof perCity)[number]) => number) => perCity.reduce((sum, c) => sum + f(c), 0) / perCity.length;
const weather = {
  cities: perCity.length,
  days: perCity.reduce((sum, c) => sum + c.days, 0),
  gain: Math.round(average((c) => c.gain)),
  notAfternoon: average((c) => c.notAfternoon),
};

const round = (x: number) => Math.round(x * 10000) / 10000;
const evidence = {
  people: PEOPLE,
  rules: rules.map((r) => ({ name: r.name, caught: round(r.caught), extra: round(r.extra) })),
  calibration: { likely: round(calibration.likely), maybe: round(calibration.maybe), clear: round(calibration.clear) },
  weather: { ...weather, notAfternoon: round(weather.notAfternoon) },
};
writeFileSync('src/data/evidence.json', `${JSON.stringify(evidence, null, 2)}\n`);

const pc = (x: number) => `${Math.round(x * 100)}%`;
const report = `# What was tested, and how

Made by \`npm run validate\`. The same seed gives the same numbers every time.

## The window, on ${PEOPLE} made-up patients

No patient has used the app during treatment yet. These are simulated people whose real window is known, so the app's answer can be checked. Each has ${CYCLES} cycles of ${EVERY} days. They come in three kinds, and none of them follows the app's own formula:

- **steady**: every cycle adds a fixed number of days
- **jump**: cycles 2 to 12 are twice as long as the first, as severity was in the N08CB trial
- **erratic**: every cycle is drawn anew, so there is no pattern to learn

A quarter of all notes are missing at random. From the third cycle on, the app makes its window on the infusion day, from the notes of earlier cycles only. The table looks at the days after day 5, because the app always keeps the five days of the care team.

| Rule | Cold days it warned about | Good days marked by mistake, per cycle |
|---|---|---|
${rules.map((r) => `| ${r.name} | ${pc(r.caught)} | ${r.extra.toFixed(1)} |`).join('\n')}

How often cold really bothered, by what the window said: likely ${pc(calibration.likely)}, maybe ${pc(calibration.maybe)}, probably not ${pc(calibration.clear)}.

Cold days after day 5 that the window (likely or maybe) warned about, by kind: steady ${pc(byKind[0]!.app / byKind[0]!.real)}, jump ${pc(byKind[1]!.app / byKind[1]!.real)}, erratic ${pc(byKind[2]!.app / byKind[2]!.real)}.

What this does not show: that real people write notes as these do, or that real windows behave like any of the three kinds.

## The hours, on last winter's real weather

Hourly weather from December 1, 2025 to February 28, 2026 in ${weather.cities} American cities (${weather.days.toLocaleString('en-US')} days), from Open-Meteo. "Feels like" is the wind chill of the National Weather Service. The gain compares the colder hour of the warmest two-hour stretch between 7 am and 10 pm with 8 am.

| City | Warmest two hours against 8 am | Days when they were not between noon and 5 pm |
|---|---|---|
${perCity.map((c) => `| ${c.name} | ${c.gain.toFixed(1)}° F warmer | ${pc(c.notAfternoon)} |`).join('\n')}
| **All** | **${average((c) => c.gain).toFixed(1)}° F warmer** | **${pc(weather.notAfternoon)}** |

## The counter

The warming times come from textbook formulas for still air (Churchill and Chu) and for heat from the walls (Stefan-Boltzmann). The unit tests check that the heat flow is in the usual range of 9 to 11 W per square meter and degree, and that the result agrees with the simple exponential curve within 8%. No kitchen has been measured.
`;
writeFileSync('docs/VALIDATION.md', report);
console.log(report);
