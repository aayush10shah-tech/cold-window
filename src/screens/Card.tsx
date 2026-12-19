import { useState } from 'react';
import { addDays, fullDate, type Day } from '../engine/days';
import type { Outlook } from '../engine/outlook';
import { Choice } from '../ui/parts';
import { Rose } from '../ui/knit';
import type { View } from '../view';

type Language = 'en' | 'es';

interface Words {
  title: string;
  from: (first: string, last: string) => string;
  maybe: (last: string) => string;
  rules: string[];
  happens: string;
  help: string[];
  call: string;
  calls: string[];
  phone: string;
  next: string;
  foot: string;
}

/** The same sourced tips as everywhere else, short enough for a fridge door. */
const CARD: Record<Language, Words> = {
  en: {
    title: 'Cold can hurt',
    from: (first, last) => `From ${first} to ${last}`,
    maybe: (last) => `Maybe until ${last}`,
    rules: [
      'Nothing colder than the room to eat or drink. No ice. Use a straw.',
      'Gloves on before the fridge, the freezer, the car door and anything metal.',
      'Outside: hat, gloves, and a scarf over mouth and nose. Shallow breaths.',
      'Wash with warm water. Socks on cold floors.',
    ],
    happens: 'If it happens',
    help: ['Throat feels tight: sip something warm.', 'Hands tingle: run warm water over them. Let someone else check that it is not too hot.'],
    call: 'Call, do not wait',
    calls: [
      'Trouble breathing: go to the emergency department.',
      'Fever of 100.4 °F (38 °C) or higher: call the doctor right away.',
      'Numbness that does not stop: call the care team.',
    ],
    phone: 'Care team phone',
    next: 'Next infusion',
    foot: 'From patient pages by MedlinePlus, OncoLink, ONS, MD Anderson, MSK, Chemocare, CURE, NCI and CDC. Not medical advice: what the care team says comes first.',
  },
  es: {
    title: 'El frío puede doler',
    from: (first, last) => `Del ${first} al ${last}`,
    maybe: (last) => `Tal vez hasta el ${last}`,
    rules: [
      'No comer ni beber nada más frío que la temperatura ambiente. Sin hielo. Usar un popote (pajilla).',
      'Ponerse guantes antes de tocar el refrigerador, el congelador, la puerta del auto o cualquier metal.',
      'Afuera: gorro, guantes y una bufanda sobre la boca y la nariz. Respiraciones cortas.',
      'Lavarse con agua tibia. Calcetines en los pisos fríos.',
    ],
    happens: 'Si pasa',
    help: ['La garganta se siente apretada: tomar sorbos de algo tibio.', 'Las manos hormiguean: ponerlas bajo agua tibia. Que otra persona revise que no esté muy caliente.'],
    call: 'Llamar sin esperar',
    calls: [
      'Dificultad para respirar: ir a la sala de emergencias.',
      'Fiebre de 100.4 °F (38 °C) o más: llamar al médico de inmediato.',
      'Entumecimiento que no se quita: llamar al equipo médico.',
    ],
    phone: 'Teléfono del equipo médico',
    next: 'Próxima infusión',
    foot: 'De páginas para pacientes de MedlinePlus, OncoLink, ONS, MD Anderson, MSK, Chemocare, CURE, NCI y CDC. No es consejo médico: lo que diga el equipo médico va primero.',
  },
};

/** One page for the fridge door, in the language of whoever opens the fridge. */
export function FridgeCard({ name, outlook: o, next, language }: Readonly<{ name: string; outlook: Outlook; next: Day; language: Language }>) {
  const words = CARD[language];
  const date = (i: number) => fullDate(addDays(o.cycle.start, i), language === 'en' ? 'en-US' : 'es-US');
  return (
    <article className="sheet card" lang={language}>
      <header>
        <Rose wool="night" />
        <h1>
          {words.title}
          {name && <span>{name}</span>}
        </h1>
      </header>
      <p className="dates">
        <b>{words.from(date(0), date(o.likelyUntil))}</b>
        {o.maybeUntil > o.likelyUntil && <span>{words.maybe(date(o.maybeUntil))}</span>}
      </p>
      <ol>
        {words.rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ol>
      <section>
        <h2>{words.happens}</h2>
        <ul>
          {words.help.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      </section>
      <section className="card-call">
        <h2>{words.call}</h2>
        <ul>
          {words.calls.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p className="lines">{words.phone}:</p>
      </section>
      <p>
        {words.next}: <b>{fullDate(next, language === 'en' ? 'en-US' : 'es-US')}</b>
      </p>
      <footer>{words.foot}</footer>
    </article>
  );
}

export function Card({ view }: Readonly<{ view: View }>) {
  const [language, setLanguage] = useState<Language>('en');
  const [which, setWhich] = useState<'now' | 'next'>(view.outlook.cycle.start > view.today ? 'next' : 'now');
  const o = which === 'now' ? view.outlook : view.next;
  return (
    <>
      <header className="say no-print">
        <h1>A card for the fridge door</h1>
        <p>For you, and for anyone else who opens the fridge. It fits one page.</p>
      </header>
      <div className="row wrap no-print">
        <Choice
          label="Which infusion?"
          options={
            [
              ['now', `Infusion ${view.outlook.cycle.number}`],
              ['next', `Infusion ${view.next.cycle.number}`],
            ].filter((_, i) => i === 1 || view.outlook.cycle.number !== view.next.cycle.number) as ['now' | 'next', string][]
          }
          value={which}
          onPick={setWhich}
        />
        <Choice
          label="Language"
          options={[
            ['en', 'English'],
            ['es', 'Español'],
          ]}
          value={language}
          onPick={setLanguage}
        />
        <button type="button" className="main" onClick={() => window.print()}>
          Print
        </button>
      </div>
      <FridgeCard name={view.plan.name} outlook={o} next={o.cycle.end} language={language} />
      {language === 'es' && <p className="small no-print">The Spanish text was written with the help of AI. A medical translator has not checked it yet.</p>}
    </>
  );
}
