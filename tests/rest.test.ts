import { describe, expect, it } from 'vitest';
import { calendarFile, events } from '../src/engine/calendar';
import { outlook } from '../src/engine/outlook';
import { cycleOn, upcoming } from '../src/engine/plan';
import { SAMPLE, SAMPLE_NOW } from '../src/engine/sample';
import { pack, sharedOutlook, unpack } from '../src/engine/share';
import { SOURCES, TIPS } from '../src/engine/sources';
import { PREP, THINGS } from '../src/engine/things';
import { airFlow, minutesOnCounter, showMinutes, TWO_HOURS, VESSELS } from '../src/engine/warmup';
import { daytime, feelsLike, fetchForecast, findTowns, hoursOn, readForecast, showHour, showTemp, skyOf, warmest } from '../src/engine/weather';
import { canMoveTo, copyOf, EMPTY, infusionDone, readSaved, withNote, withOuting } from '../src/store';

const PLACE = { name: 'Here', lat: 45, lon: -93.3 };
const hourly = (days: number) => {
  const all = Array.from({ length: days * 24 }, (_, i) => i);
  return {
    hourly: {
      time: all.map((i) => `2027-01-${String(4 + Math.floor(i / 24)).padStart(2, '0')}T${String(i % 24).padStart(2, '0')}:00`),
      temperature_2m: all.map((i) => i % 24) as (number | null)[],
      wind_speed_10m: all.map(() => 0) as (number | null)[],
      weather_code: all.map(() => 3) as (number | null)[],
    },
  };
};

describe('weather', () => {
  it('matches the National Weather Service example and chart', () => {
    expect(feelsLike(0, 15)).toBe(-19);
    expect(feelsLike(30, 10)).toBe(21);
    expect(feelsLike(-10, 30)).toBe(-39);
  });
  it('leaves the air temperature alone when it is mild or calm', () => {
    expect(feelsLike(51, 30)).toBe(51);
    expect(feelsLike(20, 3)).toBe(20);
  });
  it('reads an answer and gives the hours of a day', () => {
    const f = readForecast(hourly(2), PLACE, 7)!;
    expect(hoursOn(f, '2027-01-05')[13]).toEqual({ hour: 13, temp: 13, wind: 0, sky: 'cloudy', feels: 13 });
    expect(hoursOn(f, '2027-01-03')).toEqual([]);
    expect(hoursOn(f, '2027-01-06')).toEqual([]);
    expect(daytime(hoursOn(f, '2027-01-04')).map((h) => h.hour)).toEqual([7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]);
  });
  it('cuts off empty hours at the end and refuses nonsense', () => {
    const late = hourly(3);
    late.hourly.temperature_2m[60] = null;
    expect(readForecast(late, PLACE, 0)?.temp).toHaveLength(48);
    const wrong = { hourly: { ...hourly(1).hourly, wind_speed_10m: new Array(24).fill('x') } };
    expect([null, {}, { hourly: { time: [] } }, wrong].map((x) => readForecast(x, PLACE, 0))).toEqual([null, null, null, null]);
  });
  it('finds the warmest two hours, which are not always in the afternoon', () => {
    expect(warmest(daytime(hoursOn(SAMPLE.forecast, '2026-01-16')))).toEqual({ from: 7, feels: 19 });
    expect(warmest(daytime(hoursOn(SAMPLE.forecast, '2026-01-19')))?.from).toBe(16);
    expect(warmest([])).toBeNull();
  });
  it('asks with a rounded position, no referrer and no cookies', async () => {
    const asked: [string, RequestInit?][] = [];
    const fake = (async (url: string, init?: RequestInit) => {
      asked.push([url, init]);
      const towns = { results: [{ name: 'Duluth', admin1: 'Minnesota', country_code: 'US', latitude: 46.78327, longitude: -92.10658 }, { name: 5 }] };
      return new Response(JSON.stringify(url.includes('geocoding') ? towns : hourly(2)));
    }) as typeof fetch;
    const [duluth] = await findTowns(' Duluth ', fake);
    expect(duluth).toEqual({ name: 'Duluth, Minnesota', lat: 46.8, lon: -92.1 });
    await fetchForecast(duluth!, 1, fake);
    expect(asked[1]![0]).toContain('latitude=46.8&longitude=-92.1&');
    asked.forEach(([, init]) => expect(init).toEqual({ credentials: 'omit', referrerPolicy: 'no-referrer' }));
  });
  it('says so when the service fails', async () => {
    await expect(fetchForecast(PLACE, 0, async () => new Response('', { status: 503 }))).rejects.toThrow('answered 503');
    await expect(fetchForecast(PLACE, 0, async () => new Response('{}'))).rejects.toThrow('cannot read');
  });
  it('writes temperatures, hours and skies for people', () => {
    expect([showTemp(-29, 'F'), showTemp(32, 'C'), showTemp(-29, 'C'), showTemp(0.2, 'F')]).toEqual(['−29°', '0°', '−34°', '0°']);
    expect([0, 9, 12, 17].map(showHour)).toEqual(['midnight', '9 am', 'noon', '5 pm']);
    expect([0, 3, 45, 61, 66, 73, 86, 95].map(skyOf)).toEqual(['clear', 'cloudy', 'fog', 'rain', 'ice', 'snow', 'snow', 'storm']);
  });
});

describe('warming up', () => {
  const minutes = (id: string) => minutesOnCounter(VESSELS.find((v) => v.id === id)!);
  it('still air and the walls together give the textbook 9 to 11 W per square meter and degree', () => {
    const flow = airFlow(4, 21, 0.1);
    expect(flow).toBeGreaterThan(9);
    expect(flow).toBeLessThan(11);
  });
  it('agrees with the simple exponential curve', () => {
    const v = VESSELS[1]!;
    const area = 2 * Math.PI * v.radius * v.height + Math.PI * v.radius ** 2;
    const simple = (((v.litres * 4186) / (9 * area)) * Math.log(32 / 5)) / 60;
    expect(Math.abs(minutes('can') - simple) / simple).toBeLessThan(0.08);
  });
  it('more water takes longer, and a warmer room is faster', () => {
    expect(minutes('glass')).toBeLessThan(minutes('bottle'));
    expect(minutes('bottle')).toBeLessThan(minutes('pitcher'));
    expect(minutesOnCounter(VESSELS[0]!, 38, 76, 11)).toBeLessThan(minutes('glass')); // both count until 65 °F
  });
  it('milk and yogurt would need longer than food may stand out', () => {
    VESSELS.filter((v) => v.perishable).forEach((v) => expect(minutesOnCounter(v)).toBeGreaterThan(TWO_HOURS));
  });
  it('rounds to a quarter of an hour', () => expect([5, 58, 100, 183].map(showMinutes)).toEqual(['about 15 minutes', 'about 1 hour', 'about 1 hour 45 minutes', 'about 3 hours']));
});

describe('tips', () => {
  it('every tip and task names a source with a real https address', () => {
    for (const tip of [...Object.values(TIPS), ...PREP]) {
      expect(tip.sources.length).toBeGreaterThan(0);
      tip.sources.forEach((s) => expect(SOURCES[s].url).toMatch(/^https:\/\/\S+$/));
    }
    THINGS.forEach((t) => expect(t.tips.length).toBeGreaterThan(0));
  });
  it('every source is used', () => {
    const used = new Set<string>([...Object.values(TIPS), ...PREP].flatMap((t) => [...t.sources]));
    expect(Object.keys(SOURCES).filter((s) => !used.has(s))).toEqual(['nws', 'n08cb']); // these two explain the weather and the model
  });
});

describe('the calendar file', () => {
  const p = SAMPLE.plan;
  const list = events(outlook(p, SAMPLE.notes, cycleOn(p, '2026-01-16')!), outlook(p, SAMPLE.notes, upcoming(p)));
  const file = calendarFile(list, SAMPLE_NOW);
  it('holds both windows and the evening before the infusion', () => {
    expect(file).toContain('DTSTART;VALUE=DATE:20260112\r\nDTEND;VALUE=DATE:20260120');
    expect(file).toContain('DTSTART:20260125T180000');
    expect(list.map((e) => e.title)).toEqual([
      'Cold-sensitive days (cycle 6)',
      'Cold may still bother you',
      'Infusion tomorrow: get ready for the cold',
      'Cold-sensitive days (cycle 7)',
      'Cold may still bother you',
    ]);
  });
  it('follows the format: line ends, line length, escaping, pairs', () => {
    expect(file.endsWith('END:VCALENDAR\r\n')).toBe(true);
    file.split('\r\n').forEach((line) => expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75));
    expect(file.replaceAll('\r\n ', '')).toContain('hat\\, gloves\\, a scarf');
    expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(5);
    expect(file.replaceAll('\r\n', '')).not.toMatch(/[\n\r]/);
  });
});

describe('the link for a helper', () => {
  const o = outlook(SAMPLE.plan, SAMPLE.notes, cycleOn(SAMPLE.plan, '2026-01-16')!);
  const link = pack({ ...SAMPLE.plan, name: 'Zoë' }, o, 50);
  it('carries the window and nothing about the notes', () => {
    expect(link).toMatch(/^[\w-]+$/);
    expect(unpack(link)).toEqual({
      name: 'Zoë',
      cycle: { number: 6, start: '2026-01-12', end: '2026-01-26' },
      teamDays: 5,
      likelyUntil: 7,
      maybeUntil: 11,
      line: 50,
      unit: 'F',
      place: SAMPLE.plan.place,
    });
    expect(sharedOutlook(unpack(link)!).days.map((d) => d.frost)).toEqual(o.days.map((d) => d.frost));
  });
  it('refuses broken links', () => {
    const bad = (x: unknown) => unpack(btoa(JSON.stringify(x)));
    expect([unpack(''), unpack('%%%'), bad({}), bad([2]), bad([1, 'a', 6, '2026-01-12', '2026-01-26', 5, 3, 11, 50, 'F'])]).toEqual([null, null, null, null, null]);
  });
});

describe('storage', () => {
  it('opens its own copy again', () => {
    const saved = { ...EMPTY, ...SAMPLE, line: 40, done: ['2026-01-26:bag'] };
    expect(readSaved(copyOf(saved))).toEqual({ ...saved, forecast: null });
    expect(readSaved(JSON.stringify(saved))).toEqual(saved);
  });
  it('refuses other files and broken plans, and drops broken notes', () => {
    expect([readSaved(''), readSaved('[]'), readSaved('{"trays":[]}'), readSaved('{"plan":{"name":"x"},"notes":[]}')]).toEqual([null, null, null, null]);
    expect(readSaved('{"plan":null,"notes":[{"day":"2027-01-04","bother":1,"triggers":["air","x"]},{"day":"soon","bother":1}]}')?.notes).toEqual([
      { day: '2027-01-04', bother: 1, triggers: ['air'] },
    ]);
  });
  it('one note a day, one outing an hour', () => {
    const twice = withNote(withNote(EMPTY, { day: '2027-01-05', bother: 2, triggers: [] }), { day: '2027-01-05', bother: 1, triggers: [] });
    expect(twice.notes).toEqual([{ day: '2027-01-05', bother: 1, triggers: [] }]);
    expect(withOuting(withOuting(EMPTY, { at: '2027-01-05T09', feels: 20, bothered: true }), { at: '2027-01-05T09', feels: 20, bothered: false }).outings).toHaveLength(1);
  });
  it('plans the next infusion from the day the last one really happened', () => {
    const p = infusionDone(SAMPLE.plan, '2026-01-29');
    expect([p.infusions.at(-1), p.next]).toEqual(['2026-01-29', '2026-02-12']);
    expect([canMoveTo(SAMPLE.plan, '2026-01-12'), canMoveTo(SAMPLE.plan, '2026-02-02'), canMoveTo(SAMPLE.plan, 'x')]).toEqual([false, true, false]);
  });
});
