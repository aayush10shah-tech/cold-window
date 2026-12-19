import { useState } from 'react';
import { addDays, daysBetween, fullDate, weekday, type Day } from '../engine/days';
import type { Outlook } from '../engine/outlook';
import type { Bother, Note, Trigger } from '../engine/plan';
import { CALL, IF_IT_HAPPENS, OUTSIDE } from '../engine/sources';
import { BOTHER_WORDS, headline, TRIGGER_WORDS } from '../engine/words';
import { canMoveTo, infusionDone, withNote, withOuting } from '../store';
import { Legend, Panes } from '../ui/Panes';
import { CallBox, Choice, Tips } from '../ui/parts';
import { Scarf } from '../ui/Scarf';
import type { View } from '../view';

/** The planned day has come. The app never assumes that the infusion took place. */
function InfusionQuestion({ view }: Readonly<{ view: View }>) {
  const { plan, today, saved, change } = view;
  const [moving, setMoving] = useState(false);
  const [day, setDay] = useState('');
  const move = () => change({ ...saved, plan: day <= today ? infusionDone(plan, day) : { ...plan, next: day } });
  return (
    <section className="banner" aria-labelledby="infusion">
      <h2 id="infusion">
        Infusion {plan.firstCycle + plan.infusions.length} was planned for {plan.next === today ? 'today' : fullDate(plan.next)}. Did it happen?
      </h2>
      <div className="row">
        <button type="button" className="main" onClick={() => change({ ...saved, plan: infusionDone(plan, plan.next) })}>
          Yes
        </button>
        <button type="button" aria-expanded={moving} onClick={() => setMoving(!moving)}>
          It is on another day
        </button>
      </div>
      {moving && (
        <div className="row">
          <label>
            Which day? <input type="date" value={day} min={addDays(plan.infusions.at(-1) ?? today, 1)} onChange={(e) => setDay(e.target.value)} />
          </label>
          <button type="button" className="main" disabled={!canMoveTo(plan, day)} onClick={move}>
            Save
          </button>
        </div>
      )}
    </section>
  );
}

function Ask({ day, today, note, outlook, onNote }: Readonly<{ day: Day; today: Day; note: Note | null; outlook: Outlook; onNote: (note: Note) => void }>) {
  const bother = note?.bother ?? null;
  const toggle = (t: Trigger) => note && onNote({ ...note, triggers: note.triggers.includes(t) ? note.triggers.filter((x) => x !== t) : [...note.triggers, t] });
  const reach =
    outlook.likelyUntil > outlook.teamUntil
      ? `The frost reaches ${fullDate(addDays(outlook.cycle.start, outlook.likelyUntil))}.`
      : `The frost stays on your care team’s days, until ${fullDate(addDays(outlook.cycle.start, outlook.teamUntil))}.`;
  return (
    <section className="ask" aria-labelledby="ask">
      <h2 id="ask">{day === today ? 'Did cold bother you today?' : `Did cold bother you on ${fullDate(day)}?`}</h2>
      <Choice
        label="Did cold bother you?"
        options={BOTHER_WORDS.map((word, i) => [i as Bother, word] as const)}
        value={bother}
        onPick={(b) => onNote({ day, bother: b, triggers: b === 0 ? [] : (note?.triggers ?? []) })}
      />
      {note && bother !== 0 && (
        <fieldset className="triggers">
          <legend>What set it off?</legend>
          {(Object.keys(TRIGGER_WORDS) as Trigger[]).map((t) => (
            <label key={t}>
              <input type="checkbox" checked={note.triggers.includes(t)} onChange={() => toggle(t)} />
              {TRIGGER_WORDS[t]}
            </label>
          ))}
        </fieldset>
      )}
      <p role="status">{note ? `Written down. ${reach}` : ''}</p>
      {bother !== null && bother > 0 && (
        <details>
          <summary>If it happens again</summary>
          <Tips ids={IF_IT_HAPPENS} />
        </details>
      )}
    </section>
  );
}

const AHEAD = {
  team: 'It is inside your care team’s days.',
  likely: 'Cold will likely still bother you then.',
  maybe: 'Cold may still bother you then.',
  clear: 'Cold has probably let go by then.',
} as const;

export function Today({ view, problem }: Readonly<{ view: View; problem: string }>) {
  const { saved, plan, today, outlook: o, now, cold } = view;
  const [selected, setSelected] = useState<Day>(today);
  const said = headline(o, today);
  const pane = o.days.find((d) => d.day === selected);
  const isToday = selected === today;

  return (
    <>
      <div className="now">
        <header className="say">
          <h1>{said.title}</h1>
          <p>{said.detail}</p>
        </header>
        <div className="pane-side">
          <Panes outlook={o} forecast={saved.forecast} today={today} selected={selected} unit={plan.unit} onSelect={setSelected} />
          <Legend outlook={o} weather={saved.forecast !== null} />
        </div>
        <div className="ask-side">
          {today >= plan.next && <InfusionQuestion view={view} />}
          {pane && selected <= today && <Ask key={selected} day={selected} today={today} note={pane.note} outlook={o} onNote={(note) => view.change(withNote(saved, note))} />}
          {pane && selected > today && (
            <section className="ask">
              <h2>
                {fullDate(selected)} is day {daysBetween(o.cycle.start, selected)}.
              </h2>
              <p>{AHEAD[pane.frost]}</p>
              <button type="button" onClick={() => setSelected(today)}>
                Back to today
              </button>
            </section>
          )}
        </div>
      </div>
      <div className="two">
        <section aria-labelledby="outside">
          <h2 id="outside">{isToday ? 'Going out today?' : `Outside on ${weekday(selected)}`}</h2>
          {saved.forecast ? (
            <Scarf
              key={selected}
              forecast={saved.forecast}
              day={selected}
              today={today}
              nowHour={now.getHours()}
              line={cold.line}
              unit={plan.unit}
              outings={saved.outings}
              onOuting={(outing) => view.change(withOuting(saved, outing))}
            />
          ) : (
            <p>
              {plan.place ? 'No forecast yet.' : 'Without a town there is no weather here.'} <a href={view.href('setup')}>{plan.place ? 'Check my town' : 'Add my town'}</a>
            </p>
          )}
          {problem && <p role="status">{problem}</p>}
        </section>
        <section aria-labelledby="before">
          <h2 id="before">Before you open the door</h2>
          {pane && pane.frost === 'clear' && <p>Cold has probably let go by then. These are for the days when it has not.</p>}
          <Tips ids={OUTSIDE} />
        </section>
      </div>
      <CallBox ids={CALL} />
    </>
  );
}
