import { useState } from 'react';
import { fullDate, weekday, type Day } from '../engine/days';
import type { Outing } from '../engine/line';
import { daytime, FREEZES_SKIN, hoursOn, showHour, showTemp, warmest, type Forecast, type Hour } from '../engine/weather';
import { Fabric, Fringe, woolFor } from './knit';
import { From } from './parts';

interface Props {
  forecast: Forecast;
  day: Day;
  today: Day;
  /** The hour on the clock now, for today. */
  nowHour: number;
  line: number;
  unit: 'F' | 'C';
  outings: readonly Outing[];
  /** Missing for a helper, who cannot write notes. */
  onOuting?: (outing: Outing) => void;
}

const outingAt = (day: Day, hour: number): string => `${day}T${String(hour).padStart(2, '0')}`;

function Details({ h, ask, outing, unit, onAnswer }: Readonly<{ h: Hour; ask: boolean; outing: Outing | undefined; unit: 'F' | 'C'; onAnswer: (bothered: boolean) => void }>) {
  return (
    <div className="hour-details">
      <p>
        The air is {showTemp(h.temp, unit)} with {unit === 'F' ? `${Math.round(h.wind)} mph` : `${Math.round(h.wind * 1.609)} km/h`} of wind.
        {h.feels <= FREEZES_SKIN && (
          <>
            {' '}
            At {showTemp(FREEZES_SKIN, unit)} bare skin can freeze in 30 minutes. <From sources={['nws']} />
          </>
        )}
      </p>
      {ask && (
        <div className="choice" role="group" aria-label={`Were you outside around ${showHour(h.hour)}?`}>
          <span>Were you outside then?</span>
          <button type="button" aria-pressed={outing?.bothered === false} onClick={() => onAnswer(false)}>
            It was fine
          </button>
          <button type="button" aria-pressed={outing?.bothered === true} onClick={() => onAnswer(true)}>
            It bothered me
          </button>
        </div>
      )}
    </div>
  );
}

/** The day outside as a knitted scarf: one stripe an hour. Mustard is above the person's cold line, blue is below it. */
export function Scarf({ forecast, day, today, nowHour, line, unit, outings, onOuting }: Readonly<Props>) {
  const [open, setOpen] = useState<number | null>(null);
  const all = daytime(hoursOn(forecast, day));
  const ahead = day === today ? all.filter((h) => h.hour >= nowHour) : all;
  const best = warmest(ahead);
  const coldest = ahead.reduce<Hour | null>((min, h) => (min && min.feels <= h.feels ? min : h), null);
  if (all.length === 0) return <p>The forecast does not reach {fullDate(day)} yet.</p>;
  const last = all[all.length - 1];

  return (
    <div className="scarf">
      {best && coldest && (
        <p className="best">
          <b>
            Warmest: {showHour(best.from)} to {showHour(best.from + 2)}, feels like {showTemp(best.feels, unit)} or a bit more.
          </b>{' '}
          Coldest: {showHour(coldest.hour)}, feels like {showTemp(coldest.feels, unit)}.
        </p>
      )}
      <ol aria-label={`${day === today ? 'Today' : weekday(day)}, hour by hour`}>
        {all.map((h) => {
          const past = day < today || (day === today && h.hour < nowHour);
          const outing = outings.find((o) => o.at === outingAt(day, h.hour));
          const isBest = best !== null && !past && (h.hour === best.from || h.hour === best.from + 1);
          return (
            <li key={h.hour} className={past ? 'past' : undefined}>
              <button type="button" className="hour" aria-expanded={open === h.hour} onClick={() => setOpen(open === h.hour ? null : h.hour)}>
                <span className="time">{showHour(h.hour)}</span>
                <span className="stripe">
                  <Fabric wool={woolFor(h.feels, line)} />
                </span>
                <span className="feels">{showTemp(h.feels, unit)}</span>
                <span className="tag">
                  {h.sky === 'snow' || h.sky === 'rain' || h.sky === 'ice' || h.sky === 'storm' ? h.sky : ''}
                  {isBest && <b> warmest</b>}
                  {outing && <i> {outing.bothered ? 'bothered you' : 'was fine'}</i>}
                </span>
              </button>
              {open === h.hour && (
                <Details
                  h={h}
                  unit={unit}
                  outing={outing}
                  ask={onOuting !== undefined && (day < today || (day === today && h.hour <= nowHour))}
                  onAnswer={(bothered) => onOuting?.({ at: outingAt(day, h.hour), feels: h.feels, bothered })}
                />
              )}
            </li>
          );
        })}
      </ol>
      <div className="scarf-end">
        <Fringe wool={woolFor(last?.feels ?? 0, line)} />
      </div>
    </div>
  );
}
