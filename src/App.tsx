import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { dayOf } from './engine/days';
import type { Place } from './engine/plan';
import { SAMPLE, SAMPLE_NOW } from './engine/sample';
import { unpack } from './engine/share';
import { fetchForecast, type Forecast } from './engine/weather';
import { Card } from './screens/Card';
import { Cycles, Notes } from './screens/Cycles';
import { Helper } from './screens/Helper';
import { How } from './screens/How';
import { Setup } from './screens/Setup';
import { Things } from './screens/Things';
import { Today } from './screens/Today';
import { load, save, type Saved } from './store';
import { Fabric, Rose, Wordmark, Yarn } from './ui/knit';
import { makeView, SCREENS, type Screen } from './view';

interface Route {
  mode: 'mine' | 'sample' | 'for';
  screen: Screen;
  code: string;
}

/** Addresses look like #/things, #/sample/things and #/for/<packed window>. */
function readRoute(hash: string): Route {
  const [first = '', second = ''] = hash.replace(/^#\/?/, '').split('/');
  const screen = (name: string): Screen => SCREENS.find((s) => s === name) ?? 'today';
  if (first === 'for') return { mode: 'for', screen: 'today', code: second };
  return first === 'sample' ? { mode: 'sample', screen: screen(second), code: '' } : { mode: 'mine', screen: screen(first), code: '' };
}

function useRoute(): Route {
  const [route, setRoute] = useState(() => readRoute(location.hash));
  useEffect(() => {
    const change = () => setRoute(readRoute(location.hash));
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  return route;
}

/** The clock, checked every minute and whenever someone comes back to the page. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return now;
}

const HOUR = 3_600_000;
const same = (a: Place, b: Place): boolean => a.lat === b.lat && a.lon === b.lon;

/** Keeps the forecast fresh. Without a connection the last one stays on screen, and the page says how old it is. */
function useForecast(place: Place | null, kept: Forecast | null, now: Date, onNew: (f: Forecast) => void): string {
  const [failed, setFailed] = useState(0);
  const usable = place && kept && same(kept.place, place) ? kept : null;
  const old = place !== null && (usable === null || now.getTime() - usable.got > HOUR) && now.getTime() - failed > 60_000;
  const asking = useRef(false);
  useEffect(() => {
    if (!old || !place || asking.current) return;
    asking.current = true;
    fetchForecast(place, Date.now())
      .then((f) => {
        setFailed(0);
        onNew(f);
      })
      .catch(() => setFailed(Date.now()))
      .finally(() => {
        asking.current = false;
      });
  }, [old, place, onNew]);
  if (failed === 0) return '';
  const when = usable ? new Date(usable.got).toLocaleString('en-US', { weekday: 'long', hour: 'numeric', minute: '2-digit' }) : '';
  return usable ? `The weather service cannot be reached. This forecast is from ${when}.` : 'The weather service cannot be reached. The window works without it.';
}

const TABS: readonly (readonly [Screen, string])[] = [
  ['today', 'Today'],
  ['things', 'Cold things'],
  ['cycles', 'My cycles'],
  ['card', 'Fridge card'],
];

export function App() {
  const route = useRoute();
  const clock = useNow();
  const [mine, setMine] = useState<Saved>(load);
  const [sample, setSample] = useState<Saved>(SAMPLE);
  const [kept, setKept] = useState(true);
  const main = useRef<HTMLElement>(null);

  const isSample = route.mode === 'sample';
  const saved = isSample ? sample : mine;
  const now = isSample ? SAMPLE_NOW : clock;
  const shared = useMemo(() => (route.mode === 'for' ? unpack(route.code) : null), [route]);

  const change = useCallback(
    (next: Saved) => {
      if (isSample) setSample(next);
      else {
        setMine(next);
        setKept(save(next));
      }
    },
    [isSample],
  );
  const newForecast = useCallback((forecast: Forecast) => {
    setMine((old) => {
      const next = { ...old, forecast };
      setKept(save(next));
      return next;
    });
  }, []);

  // The example brings its own weather. A helper's window asks for the weather of its place, but saves nothing.
  const [helperForecast, setHelperForecast] = useState<Forecast | null>(null);
  const wanted = route.mode === 'mine' ? (mine.plan?.place ?? null) : (shared?.place ?? null);
  const problem = useForecast(isSample ? null : wanted, route.mode === 'mine' ? mine.forecast : helperForecast, clock, route.mode === 'mine' ? newForecast : setHelperForecast);

  const prefix = isSample ? '#/sample/' : '#/';
  const href = useCallback((screen: Screen) => `${prefix}${screen}`, [prefix]);
  const current = useMemo(() => {
    if (!saved.plan) return null;
    const { place } = saved.plan;
    const forecast = saved.forecast && place && same(saved.forecast.place, place) ? saved.forecast : null;
    return makeView({ ...saved, forecast }, saved.plan, now, change, href);
  }, [saved, now, change, href]);

  useEffect(() => {
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [route.mode, route.screen]);

  const screen = () => {
    if (route.screen === 'how') return <How />;
    if (route.mode === 'for') {
      if (!shared) return <p className="say">This link is not complete. Ask for a new one.</p>;
      return <Helper shared={shared} forecast={helperForecast} problem={problem} now={now} today={dayOf(now)} />;
    }
    if (!current || route.screen === 'setup') {
      const done = (plan: NonNullable<Saved['plan']>) => {
        change({ ...saved, plan });
        location.hash = href('today');
      };
      return <Setup key={isSample ? 'sample' : 'mine'} saved={saved} today={dayOf(now)} sample="#/sample/today" onSave={done} />;
    }
    switch (route.screen) {
      case 'things':
        return <Things view={current} />;
      case 'cycles':
        return <Cycles view={current} />;
      case 'card':
        return <Card view={current} />;
      case 'notes':
        return <Notes view={current} />;
      default:
        return <Today view={current} problem={problem} />;
    }
  };

  const tabs = route.mode !== 'for' && current !== null;
  return (
    <>
      <Yarn />
      <a className="skip" href="#main" onClick={(e) => (e.preventDefault(), main.current?.focus())}>
        Skip to the page
      </a>
      <header className="top no-print">
        <Fabric wool="night" scale={1} />
        <a href={current || isSample ? href('today') : '#/'} aria-label="Cold Window, today">
          <Rose />
          <Wordmark />
        </a>
      </header>
      {tabs && (
        <nav className="tabs no-print" aria-label="Screens">
          {TABS.map(([name, text]) => (
            <a key={name} href={href(name)} aria-current={route.screen === name ? 'page' : undefined}>
              {text}
            </a>
          ))}
        </nav>
      )}
      <main id="main" ref={main} tabIndex={-1}>
        {isSample && (
          <p className="note no-print">
            <span>
              <b>An example.</b> Dana is made up. The weather is real: Minneapolis, January 2026.
            </span>{' '}
            <a href="#/setup">Set up mine</a>
          </p>
        )}
        {!kept && (
          <p className="note" role="alert">
            This browser does not let the page save anything, so your notes will be gone when you close it. Use “Save a copy” on My cycles.
          </p>
        )}
        {screen()}
      </main>
      <footer className="foot no-print">
        <a href={isSample ? '#/sample/how' : '#/how'}>How it works, sources and privacy</a>
        <span>Not medical advice. Your care team’s instructions come first.</span>
      </footer>
    </>
  );
}
