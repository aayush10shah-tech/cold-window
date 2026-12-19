/** Downloads last winter's hourly weather for twelve cold American cities, once. Run: npx vite-node scripts/get-winter.ts */
import { writeFileSync } from 'node:fs';

const CITIES = {
  Minneapolis: [45, -93.3],
  Chicago: [41.9, -87.6],
  Detroit: [42.3, -83],
  Cleveland: [41.5, -81.7],
  Buffalo: [42.9, -78.9],
  Boston: [42.4, -71.1],
  Pittsburgh: [40.4, -80],
  Denver: [39.7, -105],
  Milwaukee: [43, -87.9],
  Omaha: [41.3, -96],
  Burlington: [44.5, -73.2],
  Fargo: [46.9, -96.8],
} as const;
const list = (i: 0 | 1) =>
  Object.values(CITIES)
    .map((c) => c[i])
    .join(',');
const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${list(0)}&longitude=${list(1)}&start_date=2025-12-01&end_date=2026-02-28&hourly=temperature_2m,wind_speed_10m&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto`;
const answer = (await (await fetch(url)).json()) as { hourly: { time: string[]; temperature_2m: number[]; wind_speed_10m: number[] } }[];
const cities = Object.keys(CITIES).map((name, i) => ({
  name,
  start: answer[i]?.hourly.time[0]?.slice(0, 10),
  temp: answer[i]?.hourly.temperature_2m,
  wind: answer[i]?.hourly.wind_speed_10m,
}));
writeFileSync('docs/data/winter-2025-26.json', `${JSON.stringify({ source: 'Open-Meteo historical weather (ERA5), CC BY 4.0, https://open-meteo.com', cities })}\n`);
console.log(cities.map((c) => `${c.name} ${c.start} ${c.temp?.length}`).join('\n'));
