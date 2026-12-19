import { useState, type FormEvent } from 'react';
import { addDays, daysBetween, isDay, type Day } from '../engine/days';
import type { Place, Plan } from '../engine/plan';
import { findTowns } from '../engine/weather';
import { SAMPLE, SAMPLE_NOW } from '../engine/sample';
import { LIMITS, type Saved } from '../store';
import { Legend, Panes } from '../ui/Panes';
import { Choice, From, Stepper } from '../ui/parts';
import { makeView } from '../view';

const days = (n: number): string => (n === 1 ? 'day' : 'days');

/** Finds a town by name. Nothing is asked while typing: only the finished word is sent. */
function Town({ place, onPick }: Readonly<{ place: Place | null; onPick: (place: Place | null) => void }>) {
  const [name, setName] = useState('');
  const [found, setFound] = useState<Place[] | null>(null);
  const [said, setSaid] = useState('');
  const search = async () => {
    setSaid('Looking…');
    try {
      const towns = await findTowns(name);
      setFound(towns);
      setSaid(towns.length > 0 ? 'Which one?' : `No town called “${name}”. Try the nearest larger one.`);
    } catch {
      setSaid('The weather service cannot be reached right now. You can add your town later.');
    }
  };
  if (place) {
    return (
      <p className="row">
        <b>{place.name}</b>
        <button type="button" onClick={() => onPick(null)}>
          Change
        </button>
      </p>
    );
  }
  return (
    <>
      <div className="row">
        <label className="grow">
          <span className="sr">Town</span>
          <input
            value={name}
            placeholder="Town or city"
            autoComplete="off"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              if (name.trim().length > 1) void search();
            }}
          />
        </label>
        <button type="button" disabled={name.trim().length < 2} onClick={() => void search()}>
          Find it
        </button>
      </div>
      <p role="status">{said}</p>
      {found && found.length > 0 && (
        <ul className="towns">
          {found.map((p) => (
            <li key={`${p.name}${p.lat}${p.lon}`}>
              <button type="button" onClick={() => onPick(p)}>
                {p.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** What a first visitor sees: the window of the example, and what this is for. */
function Welcome({ sample }: Readonly<{ sample: string }>) {
  const view = makeView(
    SAMPLE,
    SAMPLE.plan,
    SAMPLE_NOW,
    () => undefined,
    () => sample,
  );
  return (
    <div className="now">
      <header className="say">
        <h1>After oxaliplatin, cold can hurt for days.</h1>
        <p>Cold Window shows on which days, how cold it feels outside hour by hour, and what hospitals tell patients to do. It learns how long it lasts for you.</p>
        <p>What you write stays on this device.</p>
      </header>
      <div className="pane-side">
        <Panes outlook={view.outlook} forecast={SAMPLE.forecast} today={view.today} selected={view.today} unit="F" onSelect={() => (location.hash = sample)} />
        <Legend outlook={view.outlook} weather={false} />
      </div>
      <div className="ask-side">
        <a className="button main large" href={sample}>
          Look at this example
        </a>
        <button type="button" className="large" onClick={() => document.getElementById('plan')?.scrollIntoView({ behavior: 'smooth' })}>
          Set up mine
        </button>
      </div>
    </div>
  );
}

const metric = (): boolean => !/^en-(US|LR|BS|BZ|KY|PW)$/i.test(navigator.language);

export function Setup({ saved, today, sample, onSave }: Readonly<{ saved: Saved; today: Day; sample: string; onSave: (plan: Plan) => void }>) {
  const old = saved.plan;
  const [started, setStarted] = useState(old ? old.infusions.length > 0 : true);
  const [last, setLast] = useState<string>(old?.infusions.at(-1) ?? '');
  const [first, setFirst] = useState<string>(old?.next ?? '');
  const [cycle, setCycle] = useState(old ? Math.max(1, old.firstCycle + old.infusions.length - 1) : 1);
  const [every, setEvery] = useState(old?.every ?? 14);
  const [teamDays, setTeamDays] = useState(old?.teamDays ?? 5);
  const [place, setPlace] = useState<Place | null>(old?.place ?? null);
  const [name, setName] = useState(old?.name ?? '');
  const [unit, setUnit] = useState<'F' | 'C'>(old?.unit ?? (metric() ? 'C' : 'F'));
  const [low, setLow] = useState<[number, number] | null>(old?.lowCounts ?? null);
  const [other, setOther] = useState(every !== 14 && every !== 21);

  const lastFine = isDay(last) && last <= today && daysBetween(last, today) <= 120;
  const firstFine = isDay(first) && first >= today;
  const ready = started ? lastFine : firstFine;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    // Earlier infusions stay as they were, so the notes keep their cycles.
    const before = started ? (old?.infusions.slice(0, -1).filter((d) => d < last) ?? []) : [];
    const infusions = started ? [...before, last] : [];
    const firstCycle = started ? Math.max(1, cycle - before.length) : 1;
    const planned = old && last === old.infusions.at(-1) && every === old.every ? old.next : addDays(last, every);
    onSave({ name: name.trim().slice(0, 40), infusions, firstCycle, next: started ? planned : first, every, teamDays, lowCounts: low, place, unit });
  };

  return (
    <>
      {!old && <Welcome sample={sample} />}
      <form className="setup" id="plan" onSubmit={submit}>
        {old ? <h1>Change my plan</h1> : <h2>Set up mine. It takes a minute.</h2>}

        <fieldset>
          <legend>{started ? 'When was your last oxaliplatin infusion?' : 'When is your first oxaliplatin infusion?'}</legend>
          {started ? (
            <input type="date" aria-label="Day of the last infusion" value={last} max={today} onChange={(e) => setLast(e.target.value)} required />
          ) : (
            <input type="date" aria-label="Day of the first infusion" value={first} min={today} onChange={(e) => setFirst(e.target.value)} required />
          )}
          <label className="check">
            <input type="checkbox" checked={!started} onChange={(e) => setStarted(!e.target.checked)} /> I have not had one yet
          </label>
          {started && <Stepper label="Which infusion was it?" value={cycle} range={LIMITS.cycle} onChange={setCycle} />}
        </fieldset>

        <fieldset>
          <legend>How often do you get it?</legend>
          <Choice
            label="How often"
            options={[
              [14, 'Every 2 weeks'],
              [21, 'Every 3 weeks'],
              [0, 'Something else'],
            ]}
            value={other ? 0 : every}
            onPick={(n) => {
              setOther(n === 0);
              if (n > 0) setEvery(n);
            }}
          />
          {other && <Stepper label="Days from one to the next" value={every} range={LIMITS.every} unit={days} onChange={setEvery} />}
        </fieldset>

        <fieldset>
          <legend>How long did your care team say to avoid cold?</legend>
          <Stepper label="After each infusion" value={teamDays} range={LIMITS.teamDays} unit={days} onChange={setTeamDays} />
          <p className="small">
            Not sure? MedlinePlus says five days after each dose. Ask your team for theirs. <From sources={['medlineplus']} />
          </p>
        </fieldset>

        <fieldset>
          <legend>Where are you? This is for the weather.</legend>
          <Town place={place} onPick={setPlace} />
          <p className="small">
            The town’s name and its position, rounded to about 7 miles, go to the free weather service Open-Meteo. Nothing else leaves this device. You can leave this empty.
          </p>
        </fieldset>

        <details open={low !== null || name !== ''}>
          <summary>More, if you like</summary>
          <label>
            Name for the fridge card <input value={name} maxLength={40} autoComplete="off" onChange={(e) => setName(e.target.value)} />
          </label>
          <Choice
            label="Degrees"
            options={[
              ['F', '°F'],
              ['C', '°C'],
            ]}
            value={unit}
            onPick={setUnit}
          />
          <label className="check">
            <input type="checkbox" checked={low !== null} onChange={(e) => setLow(e.target.checked ? [7, 12] : null)} /> My care team named days when my white blood cells are low
          </label>
          {low && (
            <>
              <Stepper label="From day" value={low[0]} range={[1, low[1]]} onChange={(n) => setLow([n, low[1]])} />
              <Stepper label="To day" value={low[1]} range={[low[0], 42]} onChange={(n) => setLow([low[0], n])} />
              <p className="small">
                Only your doctor or nurse can tell you these days. They show as dots on the window. <From sources={['cdc']} />
              </p>
            </>
          )}
        </details>

        <button type="submit" className="main large" disabled={!ready}>
          {old ? 'Save' : 'Show my window'}
        </button>
        {!ready && <p className="small">Pick the day of the infusion first.</p>}
      </form>
    </>
  );
}
