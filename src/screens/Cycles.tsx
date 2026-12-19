import { useRef, useState } from 'react';
import { calendarFile, events } from '../engine/calendar';
import { addDays, daysBetween, fullDate, shortDate } from '../engine/days';
import { outlook, seen, type Outlook } from '../engine/outlook';
import { cycles, type Note } from '../engine/plan';
import { pack } from '../engine/share';
import { PREP } from '../engine/things';
import { showTemp } from '../engine/weather';
import { BOTHER_WORDS } from '../engine/words';
import { canMoveTo, copyOf, EMPTY, readSaved } from '../store';
import { Stitch, type Wool } from '../ui/knit';
import { download, From } from '../ui/parts';
import type { View } from '../view';

const WOOL_OF: Record<Note['bother'], Wool> = { 0: 'wall', 1: 'f30', 2: 'night' };

/** Every cycle as a row of knitting: one stitch a day. */
export function Record({ view }: Readonly<{ view: View }>) {
  const { plan, saved, today, next } = view;
  const rows = cycles(plan).map((c) => outlook(plan, saved.notes, c, today));
  const width = Math.max(next.days.length, ...rows.map((r) => r.days.length));
  const length = (o: Outlook): string => {
    const s = seen(o.cycle, saved.notes);
    if (!s) return 'no notes';
    return s.clear === null ? `${s.last} days or more` : `${s.last} days`;
  };
  return (
    <div className="record">
      <table>
        <caption>One stitch is one day. Day 0 is the infusion.</caption>
        <thead>
          <tr>
            <th scope="col">Cycle</th>
            {Array.from({ length: width }, (_, i) => (
              <th key={i} scope="col">
                {i}
              </th>
            ))}
            <th scope="col">Lasted</th>
          </tr>
        </thead>
        <tbody>
          {[...rows, next].map((o) => (
            <tr key={o.cycle.start}>
              <th scope="row">{o.cycle.number}</th>
              {Array.from({ length: width }, (_, i) => {
                const d = o.days[i];
                if (!d) return <td key={i} />;
                if (d.note) {
                  return (
                    <td key={i}>
                      <Stitch wool={WOOL_OF[d.note.bother]} label={BOTHER_WORDS[d.note.bother].toLowerCase()} />
                    </td>
                  );
                }
                if (d.day < today || d.frost === 'clear') return <td key={i} aria-label={d.day < today ? 'no note' : 'probably not'} />;
                const likely = i <= o.likelyUntil;
                return (
                  <td key={i}>
                    <Stitch wool={likely ? 'f0' : 'f30'} outline label={likely ? 'likely' : 'maybe'} />
                  </td>
                );
              })}
              <td className="lasted">{o.cycle.start > today ? `maybe ${o.likelyUntil} to ${o.maybeUntil}` : length(o)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="legend">
        <li>
          <Stitch wool="night" label="" /> a lot
        </li>
        <li>
          <Stitch wool="f30" label="" /> a little
        </li>
        <li>
          <Stitch wool="wall" label="" /> no
        </li>
        <li>
          <Stitch wool="f0" outline label="" /> still to come, likely
        </li>
        <li>
          <Stitch wool="f30" outline label="" /> maybe
        </li>
      </ul>
    </div>
  );
}

/** Every time outside on a scale, and the line the marks on the scarf go by. */
function Line({ view }: Readonly<{ view: View }>) {
  const { saved, cold, plan } = view;
  const [low, high] = [Math.min(-20, ...saved.outings.map((o) => o.feels)), Math.max(70, cold.line, ...saved.outings.map((o) => o.feels))];
  const x = (f: number) => 20 + ((f - low) / (high - low)) * 560;
  const show = (f: number) => showTemp(f, plan.unit);
  const fine = saved.outings
    .filter((o) => !o.bothered)
    .map((o) => o.feels)
    .sort((a, b) => a - b);
  const worst = Math.max(-Infinity, ...saved.outings.filter((o) => o.bothered).map((o) => o.feels));
  return (
    <section aria-labelledby="line">
      <h2 id="line">Your cold line is {show(cold.line)}</h2>
      <p>
        On the scarf, hours that feel this cold or colder are blue. Patient sheets say “avoid cold weather”, but none we found says how cold. So the line starts at {show(50)},
        where the Weather Service starts to count wind chill, and then goes by your own times outside. <From sources={['nws']} />
      </p>
      <svg className="scale" viewBox="0 0 600 92" role="img" aria-label={`${saved.outings.length} times outside. Your line is at ${show(cold.line)}.`}>
        <rect x={x(low)} y="34" width={x(cold.line) - x(low)} height="14" fill="#2c658d" />
        <rect x={x(cold.line)} y="34" width={x(high) - x(cold.line)} height="14" fill="#e3a72f" />
        <line x1={x(cold.line)} x2={x(cold.line)} y1="12" y2="60" stroke="#14212b" strokeWidth="3" />
        {saved.outings.map((o) => (
          <circle key={o.at} cx={x(o.feels)} cy="41" r="9" fill={o.bothered ? '#14212b' : '#ffffff'} stroke={o.bothered ? '#ffffff' : '#14212b'} strokeWidth="3" />
        ))}
        {Array.from({ length: Math.floor((high - low) / 20) + 1 }, (_, i) => Math.ceil(low / 20) * 20 + i * 20)
          .filter((f) => f <= high)
          .map((f) => (
            <text key={f} x={x(f)} y="84" textAnchor="middle">
              {show(f)}
            </text>
          ))}
      </svg>
      <p className="small">
        <b>●</b> it bothered you &nbsp; <b>○</b> it was fine. Tap an hour on the scarf to add one.
      </p>
      {cold.raisedBy && <p>It moved up by itself, because air that felt like {show(cold.raisedBy.feels)} bothered you.</p>}
      {cold.suggestion !== null && (
        <div className="banner">
          <p>
            You were fine {fine.filter((f) => f <= (cold.suggestion ?? 0)).length} times at {show(cold.suggestion)} or colder
            {worst > -Infinity ? `, and nothing warmer than ${show(worst)} has bothered you` : ''}. Lower your line to {show(cold.suggestion)}?
          </p>
          <div className="row">
            <button type="button" className="main" onClick={() => view.change({ ...saved, line: cold.suggestion })}>
              Lower it to {show(cold.suggestion)}
            </button>
            <span>The app never lowers it by itself.</span>
          </div>
        </div>
      )}
    </section>
  );
}

function NextInfusion({ view }: Readonly<{ view: View }>) {
  const { plan, saved, change } = view;
  const [day, setDay] = useState(plan.next);
  const key = (id: string) => `${plan.next}:${id}`;
  return (
    <section aria-labelledby="next">
      <h2 id="next">
        Infusion {plan.firstCycle + plan.infusions.length}: {fullDate(plan.next)}
      </h2>
      <p>Cold can start to bother you within hours of it, so do these the evening before.</p>
      <ul className="tasks">
        {PREP.map((t) => (
          <li key={t.id}>
            <label>
              <input
                type="checkbox"
                checked={saved.done.includes(key(t.id))}
                onChange={(e) => change({ ...saved, done: e.target.checked ? [...saved.done, key(t.id)] : saved.done.filter((d) => d !== key(t.id)) })}
              />
              {t.text}
            </label>{' '}
            <From sources={t.sources} />
          </li>
        ))}
      </ul>
      <div className="row">
        <label>
          Did it move? <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
        </label>
        <button type="button" disabled={!canMoveTo(plan, day) || day === plan.next} onClick={() => change({ ...saved, plan: { ...plan, next: day } })}>
          Save the new day
        </button>
      </div>
    </section>
  );
}

function Keep({ view }: Readonly<{ view: View }>) {
  const { saved, plan, outlook: o, next, cold, now, today } = view;
  const [said, setSaid] = useState('');
  const [sure, setSure] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const link = `${location.origin}${location.pathname}#/for/${pack(plan, o, cold.line)}`;
  const share = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setSaid(
        'Link copied. Send it to someone who shops, cooks or drives for you. Your window is packed inside the link itself and is not stored anywhere. Your notes are not in it.',
      );
    } catch {
      setSaid(link);
    }
  };
  const open = async (chosen: File | undefined) => {
    const read = chosen ? readSaved(await chosen.text()) : null;
    if (read) view.change(read);
    setSaid(read ? `Opened ${chosen?.name}.` : `${chosen?.name ?? 'This file'} is not a copy saved by Cold Window.`);
    if (file.current) file.current.value = '';
  };
  return (
    <section aria-labelledby="keep">
      <h2 id="keep">Share and keep</h2>
      <div className="row wrap">
        <a className="button main" href={view.href('notes')}>
          Page for my care team
        </a>
        <button type="button" onClick={() => void share()}>
          Link for a helper
        </button>
        <button type="button" onClick={() => download('cold-window.ics', 'text/calendar', calendarFile(events(o.cycle.start > today ? null : o, next), now))}>
          Add to my calendar
        </button>
        <button type="button" onClick={() => download(`cold-window-${today}.json`, 'application/json', copyOf(saved))}>
          Save a copy
        </button>
        <button type="button" onClick={() => file.current?.click()}>
          Open a copy
        </button>
        <input ref={file} type="file" accept="application/json,.json" hidden aria-label="Saved copy" onChange={(e) => void open(e.target.files?.[0])} />
        <a className="button" href={view.href('setup')}>
          Change my plan
        </a>
        <button type="button" onClick={() => (sure ? view.change(EMPTY) : setSure(true))}>
          {sure ? 'Really delete all my notes?' : 'Delete everything'}
        </button>
      </div>
      <p role="status" className="said">
        {said}
      </p>
    </section>
  );
}

export function Cycles({ view }: Readonly<{ view: View }>) {
  const { plan, saved } = view;
  const done = cycles(plan)
    .map((c) => seen(c, saved.notes))
    .filter((s) => s !== null && s.clear !== null);
  return (
    <>
      <header className="say">
        <h1>How long does it last for you?</h1>
        <p>
          {done.length === 0
            ? 'Answer “Did cold bother you today?” until a day is fine. After one full cycle, the window starts to follow your notes.'
            : `So far cold let go after ${new Intl.ListFormat('en').format(done.map((s) => String(s?.last)))} days. Each cycle of notes makes the next window fit you better.`}
        </p>
      </header>
      <Record view={view} />
      <div className="two even">
        <Line view={view} />
        <NextInfusion key={plan.next} view={view} />
      </div>
      <Keep view={view} />
    </>
  );
}

/** A page to print and bring along. It reports, and draws no conclusions. */
export function Notes({ view }: Readonly<{ view: View }>) {
  const { plan, saved, today } = view;
  const rows = cycles(plan).map((c) => {
    const own = saved.notes.filter((n) => n.day >= c.start && n.day < c.end);
    const s = seen(c, saved.notes);
    const count = (t: Note['triggers'][number]) => own.filter((n) => n.triggers.includes(t)).length;
    const nextCame = c.end <= today;
    return {
      c,
      s,
      own,
      lot: own.filter((n) => n.bother === 2).length,
      little: own.filter((n) => n.bother === 1).length,
      air: count('air'),
      touch: count('touch'),
      drink: count('drink'),
      water: count('water'),
      through: nextCame && s !== null && s.clear === null && s.last >= daysBetween(c.start, c.end) - 1,
    };
  });
  return (
    <>
      <div className="row no-print">
        <button type="button" className="main" onClick={() => window.print()}>
          Print this page
        </button>
        <a href={view.href('cycles')}>Back</a>
      </div>
      <article className="sheet">
        <h1>Cold sensitivity between infusions</h1>
        <p>
          {plan.name && <b>{plan.name}. </b>}Notes kept at home until {fullDate(today)}. An answer a day to “Did cold bother you today?”
        </p>
        <div className="wide" role="region" aria-label="Every cycle" tabIndex={0}>
          <table className="report">
            <thead>
              <tr>
                <th scope="col">Cycle</th>
                <th scope="col">Infusion</th>
                <th scope="col">Last day it bothered</th>
                <th scope="col">Days: a lot</th>
                <th scope="col">Days: a little</th>
                <th scope="col">Set off by (days)</th>
                <th scope="col">Days noted</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.c.number}>
                  <th scope="row">{r.c.number}</th>
                  <td>{shortDate(r.c.start)}</td>
                  <td>
                    {r.s
                      ? `Day ${r.s.last}${r.s.clear === null ? (r.through ? ', until the next infusion' : ', still going') : ` (${shortDate(addDays(r.c.start, r.s.last))})`}`
                      : 'No notes'}
                  </td>
                  <td>{r.lot}</td>
                  <td>{r.little}</td>
                  <td>
                    {[
                      ['air', r.air],
                      ['touch', r.touch],
                      ['food or drink', r.drink],
                      ['water', r.water],
                    ]
                      .filter(([, n]) => Number(n) > 0)
                      .map(([t, n]) => `${t} ${n}`)
                      .join(', ') || 'not noted'}
                  </td>
                  <td>{r.own.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h2>To talk about</h2>
        <p className="lines">My questions:</p>
        <p className="small">Written by the patient with Cold Window, a free planner. It counts notes. It does not diagnose anything, and it does not give treatment advice.</p>
      </article>
    </>
  );
}
