import { useRef, useState } from 'react';
import { CALL } from '../engine/sources';
import { THINGS, type ThingId } from '../engine/things';
import { CLOSE_F, FRIDGE_F, minutesOnCounter, ROOM_F, showMinutes, TWO_HOURS, VESSELS, type Vessel } from '../engine/warmup';
import { showTemp } from '../engine/weather';
import { headline } from '../engine/words';
import { Picture } from '../ui/knit';
import { CallBox, From, Tips } from '../ui/parts';
import type { View } from '../view';

const clock = (at: Date): string => at.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
const quarter = 15 * 60_000;

/** How long the counter takes to warm something up, and when it would be ready. */
function Counter({ ids, now, unit }: Readonly<{ ids: readonly Vessel['id'][]; now: Date; unit: 'F' | 'C' }>) {
  const rows = VESSELS.filter((v) => ids.includes(v.id)).map((v) => ({ ...v, minutes: minutesOnCounter(v) }));
  const perishable = rows.some((r) => r.perishable);
  return (
    <div className="counter">
      <table>
        <caption>From the fridge to the counter</caption>
        <thead>
          <tr>
            <th scope="col">Take it out</th>
            <th scope="col">Not cold anymore</th>
            <th scope="col">{perishable ? 'May it stand out?' : 'If you start now'}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th scope="row">{r.name}</th>
              <td>{showMinutes(r.minutes)}</td>
              <td>{r.minutes > TWO_HOURS && r.perishable ? 'No: two hours at most' : clock(new Date(Math.round((now.getTime() + r.minutes * 60_000) / quarter) * quarter))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="small">
        {perishable ? (
          <>
            The counter is slower than the two-hour limit for food. Warm it on the stove, or pick something that is served warm. <From sources={['fda']} />{' '}
          </>
        ) : (
          'Easiest: leave tomorrow’s drinks out tonight. '
        )}
        Worked out for a fridge at {showTemp(FRIDGE_F, unit)} and a room at {showTemp(ROOM_F, unit)}, until it is within {unit === 'F' ? `${CLOSE_F}°` : '3°'} of the room. It is an
        estimate.
      </p>
    </div>
  );
}

export function Things({ view }: Readonly<{ view: View }>) {
  const [id, setId] = useState<ThingId>('drinks');
  const answer = useRef<HTMLElement>(null);
  const { inside } = headline(view.outlook, view.today);
  const thing = THINGS.find((t) => t.id === id) ?? THINGS[0];
  const pick = (next: ThingId) => {
    setId(next);
    // On a phone the answer is below the patches.
    requestAnimationFrame(() => answer.current?.scrollIntoView({ block: 'nearest' }));
  };
  return (
    <>
      <header className="say">
        <h1>Can I touch it? Can I drink it?</h1>
        <p>
          {inside
            ? 'You are inside your cold window. Pick something to see what the patient sheets say.'
            : 'Cold has probably let go for now. This is for the days after your next infusion.'}
        </p>
      </header>
      <div className="two things">
        <ul className="patches">
          {THINGS.map((t) => (
            <li key={t.id}>
              <button type="button" aria-pressed={t.id === id} onClick={() => pick(t.id)}>
                <Picture id={t.id} inside={t.id === id} />
                {t.name}
              </button>
            </li>
          ))}
        </ul>
        {thing && (
          <section className="answer" aria-live="polite" ref={answer}>
            <h2>{thing.question}</h2>
            <p className="big">{thing.answer}</p>
            <Tips ids={thing.tips} />
            {thing.vessels.length > 0 && <Counter ids={thing.vessels} now={view.now} unit={view.plan.unit} />}
          </section>
        )}
      </div>
      <CallBox ids={CALL} />
    </>
  );
}
