/** One time outside: how cold it felt (°F), and whether it bothered. */
export interface Outing {
  /** Day and hour, such as '2026-01-16T09'. */
  at: string;
  feels: number;
  bothered: boolean;
}

/** No patient sheet we found names a temperature. 50 °F is where the National Weather Service starts to count wind chill, so the line starts there. */
export const START_LINE = 50;

const upToFive = (f: number): number => Math.ceil(f / 5) * 5;

export interface ColdLine {
  /** Air that feels this cold or colder is marked. */
  line: number;
  /** The warmest air that bothered, when it moved the line up by itself. */
  raisedBy: Outing | null;
  /** A lower line the notes point to. The app only asks: it never takes caution away by itself. */
  suggestion: number | null;
}

/** The line sits at the warmest air that has bothered someone. It rises by itself and only drops when they say so. */
export function coldLine(outings: readonly Outing[], chosen: number | null): ColdLine {
  const base = chosen ?? START_LINE;
  const worst = outings.filter((o) => o.bothered).reduce<Outing | null>((max, o) => (max && max.feels >= o.feels ? max : o), null);
  const line = worst ? Math.max(base, upToFive(worst.feels)) : base;
  // Three good outings at or below a temperature, and none that bothered above it, are enough to ask.
  const third = outings
    .filter((o) => !o.bothered)
    .map((o) => o.feels)
    .sort((a, b) => a - b)[2];
  const lower = third === undefined ? line : Math.max(upToFive(third), worst ? upToFive(worst.feels) : -Infinity);
  return { line, raisedBy: worst && line > base ? worst : null, suggestion: lower < line ? lower : null };
}
