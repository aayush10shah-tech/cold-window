/*
 * How long until something from the fridge is no longer cold?
 *
 * A drink on the counter takes in heat from the still air around it and from the walls of the room. Both are
 * textbook formulas: Churchill and Chu for still air along an upright surface, and Stefan-Boltzmann for the
 * walls. Indoor air in winter is dry, so no heat from condensation is counted. That, and leaving out the heat
 * from the counter, makes the answer slightly too long rather than too short.
 */
export interface Vessel {
  id: 'glass' | 'can' | 'bottle' | 'pitcher' | 'milk' | 'yogurt';
  name: string;
  /** Liters, and the radius and height of the liquid in meters. */
  litres: number;
  radius: number;
  height: number;
  /** Food that needs a fridge may not stand out for more than two hours (FDA). */
  perishable: boolean;
}

export const VESSELS: Vessel[] = [
  { id: 'glass', name: 'A glass of water (8 oz)', litres: 0.237, radius: 0.035, height: 0.0616, perishable: false },
  { id: 'can', name: 'A can of soda (12 oz)', litres: 0.355, radius: 0.033, height: 0.1038, perishable: false },
  { id: 'bottle', name: 'A bottle of water (16.9 oz)', litres: 0.5, radius: 0.0325, height: 0.1507, perishable: false },
  { id: 'pitcher', name: 'A pitcher of water (2 quarts)', litres: 1.9, radius: 0.055, height: 0.2, perishable: false },
  { id: 'milk', name: 'A glass of milk (8 oz)', litres: 0.237, radius: 0.035, height: 0.0616, perishable: true },
  { id: 'yogurt', name: 'A cup of yogurt (5.3 oz)', litres: 0.15, radius: 0.0335, height: 0.0425, perishable: true },
];

export const FRIDGE_F = 38;
export const ROOM_F = 70;
/** Close enough to the room: within 5 °F of it. */
export const CLOSE_F = 5;
export const TWO_HOURS = 120;

const celsius = (f: number): number => ((f - 32) * 5) / 9;

/** Heat flow per square meter and degree, in W/(m² K), for an upright surface of this height in still air. */
export function airFlow(surface: number, room: number, height: number): number {
  const film = (surface + room) / 2 + 273.15;
  const [viscosity, spread, conducts, prandtl] = [1.47e-5, 2.07e-5, 0.0253, 0.71]; // dry air near 15 °C
  const rayleigh = (9.81 * Math.abs(room - surface) * height ** 3) / (film * viscosity * spread);
  const nusselt = 0.68 + (0.67 * rayleigh ** 0.25) / (1 + (0.492 / prandtl) ** (9 / 16)) ** (4 / 9);
  const walls = 0.9 * 5.67e-8 * ((room + 273.15) ** 2 + (surface + 273.15) ** 2) * (room + surface + 546.3);
  return (nusselt * conducts) / height + walls;
}

/** Minutes on the counter until it is within a few degrees of the room. */
export function minutesOnCounter(v: Vessel, fridgeF = FRIDGE_F, roomF = ROOM_F, closeF = CLOSE_F): number {
  const room = celsius(roomF);
  const goal = celsius(roomF - closeF);
  const area = 2 * Math.PI * v.radius * v.height + Math.PI * v.radius ** 2; // the side and the top; the bottom stands on the counter
  const stores = v.litres * 4186; // joules per degree, as for water
  let [temp, seconds] = [celsius(fridgeF), 0];
  while (temp < goal && seconds < 86_400) {
    temp += (airFlow(temp, room, v.height) * area * (room - temp) * 10) / stores;
    seconds += 10;
  }
  return seconds / 60;
}

/** "about 3 hours", "about 2 hours 45 minutes": to the nearest quarter of an hour, which is all this estimate is good for. */
export function showMinutes(minutes: number): string {
  const quarters = Math.max(1, Math.round(minutes / 15));
  const [hours, rest] = [Math.floor(quarters / 4), (quarters % 4) * 15];
  const parts = [hours > 0 ? `${hours} ${hours === 1 ? 'hour' : 'hours'}` : '', rest > 0 ? `${rest} minutes` : ''];
  return `about ${parts.filter(Boolean).join(' ')}`;
}
