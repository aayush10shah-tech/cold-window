import { daysBetween, fullDate, monthDay, shortWeekday, type Day } from '../engine/days';
import type { Frost as Level, Outlook, PaneDay } from '../engine/outlook';
import { daytime, hoursOn, showTemp, type Forecast } from '../engine/weather';
import { BOTHER_WORDS, FROST_WORDS } from '../engine/words';
import { Frost } from './Frost';

const LEVELS: Record<Level, number> = { team: 1, likely: 1, maybe: 0.42, clear: 0 };

interface Range {
  low: number;
  high: number;
}

function daytimeRange(forecast: Forecast | null, day: Day): Range | null {
  const feels = daytime(hoursOn(forecast, day)).map((h) => h.feels);
  return feels.length > 0 ? { low: Math.min(...feels), high: Math.max(...feels) } : null;
}

/** 0 for mild air to 4 for bitter cold: how dark the sky behind the pane is. */
function darkness(range: Range | null): number {
  if (!range) return 1;
  const middle = (range.low + range.high) / 2;
  return [35, 20, 0, -20].filter((limit) => middle <= limit).length;
}

function describe(d: PaneDay, range: Range | null, unit: 'F' | 'C', today: Day): string {
  return [
    `${fullDate(d.day)}, ${d.index === 0 ? 'infusion day' : `day ${d.index}`}${d.day === today ? ', today' : ''}`,
    d.frost === 'team' ? 'Inside your care team’s days' : `Cold bothers you: ${FROST_WORDS[d.frost]}`,
    range ? `Feels like ${showTemp(range.low, unit)} to ${showTemp(range.high, unit)}` : '',
    d.lowCounts ? 'Low-count day' : '',
    d.note ? `You wrote: ${BOTHER_WORDS[d.note.bother].toLowerCase()}` : '',
  ]
    .filter(Boolean)
    .join('. ');
}

/** The cycle as a window: one pane a day. Frost covers the days when cold is likely to bother. */
export function Panes({
  outlook,
  forecast,
  today,
  selected,
  unit,
  onSelect,
}: Readonly<{ outlook: Outlook; forecast: Forecast | null; today: Day; selected: Day; unit: 'F' | 'C'; onSelect: (day: Day) => void }>) {
  return (
    <div className="window">
      <ol className="sash" aria-label={`Cycle ${outlook.cycle.number}, one pane a day`}>
        {outlook.days.map((d) => {
          const range = daytimeRange(forecast, d.day);
          const classes = ['pane', `sky${darkness(range)}`, d.day === today ? 'today' : '', d.index <= outlook.teamUntil ? 'stitched' : ''];
          return (
            <li key={d.day}>
              <button
                type="button"
                className={classes.filter(Boolean).join(' ')}
                aria-pressed={d.day === selected}
                aria-label={describe(d, range, unit, today)}
                onClick={() => onSelect(d.day)}
              >
                <span className="glass">
                  <Frost level={LEVELS[d.frost]} seed={daysBetween('2020-01-01', d.day)} />
                  {range && (
                    <span className="range">
                      <b>{showTemp(range.high, unit)}</b>
                      {showTemp(range.low, unit)}
                    </span>
                  )}
                  {d.lowCounts && <span className="low" />}
                </span>
                <span className="bar">
                  <span>{d.day === today ? 'Today' : shortWeekday(d.day)}</span> <span>{Number(d.day.slice(8))}</span>
                  {d.note && <span className={`mark mark${d.note.bother}`} />}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="sill" />
    </div>
  );
}

/** What the frost and the stitches mean. */
export function Legend({ outlook, weather }: Readonly<{ outlook: Outlook; weather: boolean }>) {
  const { days } = outlook;
  const has = (level: Level) => days.some((d) => d.frost === level);
  const key = (level: number, text: string) => (
    <li>
      <span className="key">
        <Frost level={level} seed={7} open={false} />
      </span>
      {text}
    </li>
  );
  return (
    <ul className="legend">
      {key(1, 'Cold likely bothers you')}
      {has('maybe') && key(0.69, 'Maybe')}
      {has('clear') && key(0, 'Probably not')}
      <li>
        <span className="key-stitch" />
        Your care team’s days
      </li>
      {days.some((d) => d.lowCounts) && (
        <li>
          <span className="key-low" />
          Low-count days
        </li>
      )}
      {days.some((d) => d.note) && (
        <li>
          <span className="mark mark2" /> a lot <span className="mark mark1" /> a little <span className="mark" /> no
        </li>
      )}
      {weather && <li className="legend-note">Numbers: warmest and coldest it feels from 7 am to 9 pm</li>}
      <li className="legend-note">
        Cycle {outlook.cycle.number}, infusion on {monthDay(outlook.cycle.start)}
      </li>
    </ul>
  );
}
