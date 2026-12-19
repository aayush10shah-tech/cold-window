import { addDays, type Day } from './days';
import type { Outlook } from './outlook';
import { PREP } from './things';

export interface CalendarEvent {
  id: string;
  title: string;
  notes: string;
  /** First and last day for an all-day event, or one day and an hour for a reminder. */
  from: Day;
  to: Day;
  hour?: number;
}

const RULES =
  'Nothing colder than the room to eat or drink. Gloves for the fridge, the car and metal. Hat, gloves and a scarf over mouth and nose outside. Your care team’s instructions come first.';

/** The days of this cycle and of the next one, and a reminder on the evening before the next infusion. */
export function events(now: Outlook | null, next: Outlook): CalendarEvent[] {
  const window = (o: Outlook): CalendarEvent[] => [
    { id: `cold-${o.cycle.start}`, title: `Cold-sensitive days (cycle ${o.cycle.number})`, notes: RULES, from: o.cycle.start, to: addDays(o.cycle.start, o.likelyUntil) },
    ...(o.maybeUntil > o.likelyUntil
      ? [
          {
            id: `maybe-${o.cycle.start}`,
            title: 'Cold may still bother you',
            notes: RULES,
            from: addDays(o.cycle.start, o.likelyUntil + 1),
            to: addDays(o.cycle.start, o.maybeUntil),
          },
        ]
      : []),
  ];
  const eve = addDays(next.cycle.start, -1);
  const reminder = {
    id: `ready-${next.cycle.start}`,
    title: 'Infusion tomorrow: get ready for the cold',
    notes: PREP.map((t) => `- ${t.text}`).join('\n'),
    from: eve,
    to: eve,
    hour: 18,
  };
  return [...(now ? window(now) : []), reminder, ...window(next)];
}

const compact = (day: Day): string => day.replaceAll('-', '');
const escape = (text: string): string => text.replace(/[\\;,]/g, (c) => `\\${c}`).replaceAll('\n', '\\n');

/** Calendar files may not have lines longer than 75 bytes. Longer ones go on after a line break and a space. */
function fold(line: string): string {
  const parts: string[] = [];
  let part = '';
  let size = 0;
  for (const character of line) {
    const bytes = new TextEncoder().encode(character).length;
    if (size + bytes > 73) {
      parts.push(part);
      [part, size] = ['', 0];
    }
    part += character;
    size += bytes;
  }
  return [...parts, part].join('\r\n ');
}

/** A file every calendar app can open (RFC 5545). The same event keeps the same id, so importing it again updates it. */
export function calendarFile(list: readonly CalendarEvent[], now: Date): string {
  const stamp = `${now.toISOString().slice(0, 19).replace(/[-:]/g, '')}Z`;
  const body = list.flatMap((e) => [
    'BEGIN:VEVENT',
    `UID:${e.id}@cold-window`,
    `DTSTAMP:${stamp}`,
    ...(e.hour === undefined
      ? [`DTSTART;VALUE=DATE:${compact(e.from)}`, `DTEND;VALUE=DATE:${compact(addDays(e.to, 1))}`, 'TRANSP:TRANSPARENT']
      : [`DTSTART:${compact(e.from)}T${String(e.hour).padStart(2, '0')}0000`, 'DURATION:PT30M']),
    `SUMMARY:${escape(e.title)}`,
    `DESCRIPTION:${escape(e.notes)}`,
    ...(e.hour === undefined ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${escape(e.title)}`, 'END:VALARM']),
    'END:VEVENT',
  ]);
  return `${['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cold Window//EN', 'CALSCALE:GREGORIAN', ...body, 'END:VCALENDAR'].map(fold).join('\r\n')}\r\n`;
}
