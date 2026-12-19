import evidence from '../data/evidence.json';
import { SOURCES, type SourceId } from '../engine/sources';
import { From } from '../ui/parts';

const percent = (x: number): string => `${Math.round(x * 100)}%`;

/** What the app does, what it was tested on, and what it cannot do. */
export function How() {
  const { people, rules, calibration, weather } = evidence;
  return (
    <article className="how">
      <header className="say">
        <h1>How it works</h1>
        <p>
          Cold Window puts three things together: your infusion days, your own notes, and the weather where you live. It is a planner. It is not medical advice, and what your care
          team says comes first.
        </p>
      </header>

      <h2>Why cold hurts</h2>
      <p>
        Oxaliplatin is a chemotherapy drug, often given for colon cancer. In a trial with 346 patients, 89% had at least one sudden nerve symptom in the first cycle: 71% were
        sensitive to touching cold things, and 71% to swallowing them. It peaked around day 3. <From sources={['n08cb']} />
      </p>

      <h2>How the window learns</h2>
      <p>
        Nobody can look up how long it lasts for you. MedlinePlus says to avoid cold for five days. MD Anderson says a day or two at first, and later “several days, or even weeks”.
        The app starts with that wide guess. Every day you answer one question, and after each cycle it weighs what would explain your answers best.{' '}
        <From sources={['medlineplus', 'mdanderson']} />
      </p>
      <p>
        <b>It can add caution by itself. It never takes any away.</b> Your notes can make the window longer than your care team’s days, but never shorter. Your cold line moves up
        when warmer air bothers you, and only moves down when you say so.
      </p>
      <p>
        Nobody has used it during treatment yet. It was tested on {people.toLocaleString('en-US')} made-up patients whose real window was known. Their windows followed other rules
        than the app’s own, and a quarter of their notes were missing. From the third cycle on:
      </p>
      <table className="report">
        <thead>
          <tr>
            <th scope="col">Rule</th>
            <th scope="col">Cold days it warned about, after day 5</th>
            <th scope="col">Good days it marked by mistake, each cycle</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((r) => (
            <tr key={r.name}>
              <th scope="row">{r.name}</th>
              <td>{percent(r.caught)}</td>
              <td>{r.extra.toFixed(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        On days marked “likely”, cold still bothered {percent(calibration.likely)} of the made-up patients. For “maybe” it was {percent(calibration.maybe)}, and for “probably not”{' '}
        {percent(calibration.clear)}.
      </p>

      <h2>How the hours work</h2>
      <p>
        “Feels like” is the wind chill of the National Weather Service. Last winter in {weather.cities} cold American cities, the warmest two hours of the day felt {weather.gain}°
        warmer than 8 am on average. On {percent(weather.notAfternoon)} of the days they were not between noon and 5 pm, so it pays to look. <From sources={['nws']} />
      </p>
      <p>
        Weather data by{' '}
        <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">
          Open-Meteo.com
        </a>{' '}
        (CC BY 4.0).
      </p>

      <h2>What leaves your device</h2>
      <p>
        The name of the town you search for, and its position rounded to about 7 miles. Both go to Open-Meteo. Your infusions, notes and name stay in this browser. There is no
        account, no tracking and no server. A helper link carries the window inside the link itself, so whoever has the link can read it.
      </p>

      <h2>What it cannot do</h2>
      <ul>
        <li>It cannot tell cold sensitivity from anything else. If something feels wrong, call.</li>
        <li>It does not know your other medicines, and it never suggests changing a treatment.</li>
        <li>The warming times for drinks come from a physics formula, not from your kitchen.</li>
        <li>If you clear this browser’s data, your notes are gone. Save a copy now and then.</li>
      </ul>

      <h2>Where the tips come from</h2>
      <p>All pages were read on December 19, 2026.</p>
      <ul className="sources">
        {(Object.keys(SOURCES) as SourceId[]).map((id) => (
          <li key={id}>
            <a href={SOURCES[id].url} target="_blank" rel="noopener noreferrer">
              {SOURCES[id].title}
            </a>
          </li>
        ))}
      </ul>
      <p className="small">
        Made by Aayush Shah with the assistance of Claude Code for the CodeTheCure Winter Hackathon. The app itself uses no AI.{' '}
        <a href="https://github.com/aayush10shah-tech/cold-window" target="_blank" rel="noopener noreferrer">
          Read the code
        </a>
      </p>
    </article>
  );
}
