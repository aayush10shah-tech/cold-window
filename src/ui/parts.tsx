import { useId, type ReactNode } from 'react';
import { SOURCES, TIPS, type SourceId, type TipId } from '../engine/sources';

/** Small links to the pages a statement comes from. */
export function From({ sources }: Readonly<{ sources: readonly SourceId[] }>) {
  return (
    <span className="from">
      {sources.map((id) => (
        <a key={id} href={SOURCES[id].url} target="_blank" rel="noopener noreferrer" title={SOURCES[id].title}>
          {SOURCES[id].name}
        </a>
      ))}
    </span>
  );
}

export function Tips({ ids }: Readonly<{ ids: readonly TipId[] }>) {
  return (
    <ul className="tips">
      {ids.map((id) => (
        <li key={id}>
          {TIPS[id].text} <From sources={TIPS[id].sources} />
        </li>
      ))}
    </ul>
  );
}

/** A row of large buttons of which one is on. */
export function Choice<T extends string | number>({
  label,
  options,
  value,
  onPick,
}: Readonly<{ label: string; options: readonly (readonly [T, string])[]; value: T | null; onPick: (value: T) => void }>) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {options.map(([option, text]) => (
        <button key={option} type="button" aria-pressed={option === value} onClick={() => onPick(option)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** A number with a minus and a plus large enough for numb fingers. */
export function Stepper({
  label,
  value,
  range,
  unit,
  onChange,
}: Readonly<{ label: string; value: number; range: readonly [number, number]; unit?: (n: number) => string; onChange: (value: number) => void }>) {
  const id = useId();
  return (
    <div className="stepper" role="group" aria-labelledby={id}>
      <span id={id} className="stepper-label">
        {label}
      </span>
      <button type="button" aria-label={`${label}: less`} disabled={value <= range[0]} onClick={() => onChange(value - 1)}>
        −
      </button>
      <output>
        {value}
        {unit && <small> {unit(value)}</small>}
      </output>
      <button type="button" aria-label={`${label}: more`} disabled={value >= range[1]} onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}

/** The box that is on every screen. Red is used for nothing else. */
export function CallBox({ ids, children }: Readonly<{ ids: readonly TipId[]; children?: ReactNode }>) {
  const id = useId();
  return (
    <section className="call" aria-labelledby={id}>
      <h2 id={id}>Call, do not wait</h2>
      <Tips ids={ids} />
      {children}
    </section>
  );
}

/** Saves text as a file on this device. */
export function download(name: string, type: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
