import { useState } from 'react';
import { addDays, daysBetween, fullDate, weekday, type Day } from '../engine/days';
import type { Forecast } from '../engine/weather';
import { sharedOutlook, type Shared } from '../engine/share';
import { CALL } from '../engine/sources';
import { Legend, Panes } from '../ui/Panes';
import { CallBox, Tips } from '../ui/parts';
import { Scarf } from '../ui/Scarf';

/** What someone sees who was sent a link: the same window, and what they can do. Nothing here can be changed. */
export function Helper({ shared, forecast, problem, now, today }: Readonly<{ shared: Shared; forecast: Forecast | null; problem: string; now: Date; today: Day }>) {
  const o = sharedOutlook(shared);
  const [selected, setSelected] = useState<Day>(today);
  const who = shared.name || 'The person who sent you this';
  const on = (i: number) => fullDate(addDays(o.cycle.start, i));
  const index = daysBetween(o.cycle.start, today);
  const over = index > o.maybeUntil;
  return (
    <>
      <div className="now">
        <header className="say">
          <h1>{over ? `Cold has probably let go of ${shared.name || 'them'} for now.` : `Cold can hurt ${shared.name || 'them'} until ${on(o.likelyUntil)}.`}</h1>
          <p>
            {who} had chemotherapy on {on(0)}. For days after it, cold air, cold drinks and cold things can sting, or make the throat feel tight.
            {!over && o.maybeUntil > o.likelyUntil ? ` It may last until ${on(o.maybeUntil)}.` : ''}
            {today >= o.cycle.end ? ' This link is from an earlier cycle. Ask for a new one.' : ''}
          </p>
        </header>
        <div className="pane-side">
          <Panes outlook={o} forecast={forecast} today={today} selected={selected} unit={shared.unit} onSelect={setSelected} />
          <Legend outlook={o} weather={forecast !== null} />
        </div>
      </div>
      <div className="two">
        <section aria-labelledby="outside">
          <h2 id="outside">{selected === today ? 'Going out today?' : `Outside on ${weekday(selected)}`}</h2>
          {forecast && <Scarf key={selected} forecast={forecast} day={selected} today={today} nowHour={now.getHours()} line={shared.line} unit={shared.unit} outings={[]} />}
          {problem && <p role="status">{problem}</p>}
        </section>
        <div>
          <section>
            <h2>When you shop, cook or drive</h2>
            <Tips ids={['room', 'warmFood', 'fridge', 'straw', 'vents', 'drafts']} />
          </section>
          <section>
            <h2>When you go out together</h2>
            <Tips ids={['wait', 'wear', 'cover', 'doors']} />
          </section>
        </div>
      </div>
      <CallBox ids={CALL} />
    </>
  );
}
