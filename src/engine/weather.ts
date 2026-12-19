import { addDays, daysBetween, isDay, type Day } from './days';
import type { Place } from './plan';

/** Hourly weather for a place, as Open-Meteo sends it: temperatures in °F, wind in mph, and weather codes. */
export interface Forecast {
  place: Place;
  /** When it was fetched, in milliseconds. */
  got: number;
  /** The lists start at midnight of this day and hold 24 values a day, in the local time of the place. */
  start: Day;
  temp: number[];
  wind: number[];
  code: number[];
}

export type Sky = 'clear' | 'cloudy' | 'fog' | 'rain' | 'ice' | 'snow' | 'storm';

export interface Hour {
  hour: number;
  temp: number;
  wind: number;
  sky: Sky;
  /** What it feels like, in °F, rounded the way the National Weather Service does. */
  feels: number;
}

/** National Weather Service wind chill (2001). It only exists at or below 50 °F with wind above 3 mph; otherwise the air temperature counts. */
export const feelsLike = (temp: number, wind: number): number =>
  Math.round(temp <= 50 && wind > 3 ? 35.74 + 0.6215 * temp - 35.75 * wind ** 0.16 + 0.4275 * temp * wind ** 0.16 : temp);

/** The Weather Service's own example: at -19 °F, exposed skin can freeze in 30 minutes. */
export const FREEZES_SKIN = -19;

export function skyOf(code: number): Sky {
  if (code <= 1) return 'clear';
  if (code <= 3) return 'cloudy';
  if (code <= 48) return 'fog';
  if ([56, 57, 66, 67].includes(code)) return 'ice';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  return code >= 95 ? 'storm' : 'rain';
}

/** The 24 hours of a day, or none when the forecast does not reach that far. */
export function hoursOn(forecast: Forecast | null, day: Day): Hour[] {
  if (!forecast) return [];
  const from = daysBetween(forecast.start, day) * 24;
  if (from < 0 || from + 24 > forecast.temp.length) return [];
  return Array.from({ length: 24 }, (_, hour) => {
    const temp = forecast.temp[from + hour] ?? 0;
    const wind = forecast.wind[from + hour] ?? 0;
    return { hour, temp, wind, sky: skyOf(forecast.code[from + hour] ?? 0), feels: feelsLike(temp, wind) };
  });
}

/** Hours when people are up and about. */
export const DAYTIME = [7, 21] as const;
export const daytime = (hours: readonly Hour[]): Hour[] => hours.filter((h) => h.hour >= DAYTIME[0] && h.hour <= DAYTIME[1]);

/** The warmest stretch of two hours: the hour it starts, and how it feels at its coldest end. The earlier one wins a tie. */
export function warmest(hours: readonly Hour[]): { from: number; feels: number } | null {
  let best: { from: number; feels: number } | null = null;
  for (let i = 0; i + 1 < hours.length; i++) {
    const [a, b] = [hours[i], hours[i + 1]];
    if (!a || !b || b.hour !== a.hour + 1) continue;
    const feels = Math.min(a.feels, b.feels);
    if (!best || feels > best.feels) best = { from: a.hour, feels };
  }
  return best;
}

const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const numbers = (x: unknown, length: number): x is number[] => Array.isArray(x) && x.length === length && x.every((n) => typeof n === 'number' && Number.isFinite(n));

/** Checks an answer of the weather service before anything uses it. Hours at the far end that are still empty are cut off in whole days. */
export function readForecast(raw: unknown, place: Place, got: number): Forecast | null {
  const hourly = isRecord(raw) && isRecord(raw.hourly) ? raw.hourly : {};
  const { time, temperature_2m, wind_speed_10m, weather_code } = hourly;
  if (!Array.isArray(time) || ![temperature_2m, wind_speed_10m, weather_code].every(Array.isArray)) return null;
  const start = String(time[0]).slice(0, 10);
  const lists = [temperature_2m, wind_speed_10m, weather_code] as unknown[][];
  const filled = Math.min(...lists.map((list) => (list.indexOf(null) < 0 ? list.length : list.indexOf(null))));
  const length = Math.floor(filled / 24) * 24;
  const [temp, wind, code] = lists.map((list) => list.slice(0, length));
  if (length === 0 || !isDay(start) || !numbers(temp, length) || !numbers(wind, length) || !numbers(code, length)) return null;
  if (String(time[length - 1]).slice(0, 13) !== `${addDays(start, length / 24 - 1)}T23`) return null;
  return { place, got, start, temp, wind, code };
}

export const FORECAST_HOST = 'https://api.open-meteo.com';
export const TOWN_HOST = 'https://geocoding-api.open-meteo.com';

async function ask(url: string, fetcher: typeof fetch): Promise<unknown> {
  const answer = await fetcher(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!answer.ok) throw new Error(`The weather service answered ${answer.status}.`);
  return answer.json();
}

/** Two weeks back, so the window can show the days since the infusion, and 16 days ahead, which is as far as the service goes. */
export async function fetchForecast(place: Place, now: number, fetcher: typeof fetch = fetch): Promise<Forecast> {
  const query = `latitude=${place.lat}&longitude=${place.lon}&hourly=temperature_2m,wind_speed_10m,weather_code&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&past_days=14&forecast_days=16`;
  const forecast = readForecast(await ask(`${FORECAST_HOST}/v1/forecast?${query}`, fetcher), place, now);
  if (!forecast) throw new Error('The weather service sent something this app cannot read.');
  return forecast;
}

const near = (degrees: number): number => Math.round(degrees * 10) / 10;

/** Looks a town up by name. Only the name leaves the device, and only the rounded position is kept. */
export async function findTowns(name: string, fetcher: typeof fetch = fetch): Promise<Place[]> {
  const raw = await ask(`${TOWN_HOST}/v1/search?name=${encodeURIComponent(name.trim())}&count=6&language=en&format=json`, fetcher);
  const results = isRecord(raw) && Array.isArray(raw.results) ? raw.results : [];
  return results.filter(isRecord).flatMap((r) => {
    if (typeof r.name !== 'string' || typeof r.latitude !== 'number' || typeof r.longitude !== 'number') return [];
    const region = [r.admin1, r.country_code === 'US' ? null : r.country].filter((x): x is string => typeof x === 'string' && x !== r.name);
    return [{ name: [r.name, ...region].join(', '), lat: near(r.latitude), lon: near(r.longitude) }];
  });
}

export const showTemp = (f: number, unit: 'F' | 'C'): string => {
  const value = unit === 'F' ? Math.round(f) : Math.round(((f - 32) * 5) / 9);
  return `${value < 0 ? '−' : ''}${Math.abs(value)}°`;
};

/** 0 to 23 as people say it: "9 am", "noon", "5 pm". */
export function showHour(hour: number): string {
  const h = hour % 24;
  if (h === 12) return 'noon';
  if (h === 0) return 'midnight';
  return h < 12 ? `${h} am` : `${h - 12} pm`;
}
