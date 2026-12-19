import type { ReactNode } from 'react';
import type { ThingId } from '../engine/things';

/*
 * Wool is what people do about the cold, so everything that helps is drawn as knitting. One stitch is a tile of
 * 8 by 7 units with two leaves in it. Pictures and letters are charts, as in a knitting pattern: one character is
 * one stitch.
 */
const W = 8;
const H = 7;

const WOOL = {
  warm: ['#e3a72f', '#c48a17'],
  frost: ['#ffffff', '#cfdfe8'],
  night: ['#173f61', '#0f2e49'],
  f40: ['#b6d4e3', '#9abfd2'],
  f30: ['#8bb7d0', '#70a2be'],
  f20: ['#5f99bd', '#4b85a9'],
  f10: ['#3f7da6', '#316a91'],
  f0: ['#2b638e', '#1f517a'],
  below0: ['#1c4b73', '#143b5e'],
  below10: ['#133656', '#0b2741'],
  below20: ['#0b2239', '#051525'],
  wall: ['#eef1ec', '#d7dfd8'],
} as const;

export type Wool = keyof typeof WOOL;

const LEAF = 'M.4.2C.4-.5 1.2-.5 1.7 0L3.7 2.6C3.9 2.9 4 3.3 4 3.8V6.7C4 7.4 3.2 7.6 2.8 7.1L.8 4.6C.5 4.2.4 3.8.4 3.3Z';

/** The wool patterns. Drawn once for the whole page; everything else refers to them by name. */
export function Yarn() {
  return (
    <svg className="yarn" aria-hidden="true" focusable="false">
      <defs>
        <path id="leaf" d={LEAF} />
        {Object.entries(WOOL).map(([name, [light, dark]]) => (
          <pattern key={name} id={`wool-${name}`} width={W} height={H} patternUnits="userSpaceOnUse">
            <rect width={W} height={H} fill={dark} />
            <g fill={light}>
              {[-H, 0].map((y) => (
                <g key={y} transform={`translate(0 ${y})`}>
                  <use href="#leaf" />
                  <use href="#leaf" transform={`matrix(-1 0 0 1 ${W} 0)`} />
                </g>
              ))}
            </g>
          </pattern>
        ))}
      </defs>
    </svg>
  );
}

/** A stretch of plain knitting that fills its box. */
export function Fabric({ wool, scale = 1.25 }: Readonly<{ wool: Wool; scale?: number }>) {
  return (
    <svg className="fabric" aria-hidden="true" focusable="false">
      <g transform={`scale(${scale})`}>
        <rect width="4000" height="1200" fill={`url(#wool-${wool})`} />
      </g>
    </svg>
  );
}

/** The fringe at the end of a scarf. */
export function Fringe({ wool }: Readonly<{ wool: Wool }>) {
  return (
    <svg className="fringe" viewBox="0 0 96 18" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M${i * 8 + 4} 0q${i % 2 ? 1.6 : -1.6} 8 ${i % 3 ? 0.6 : -0.6} 17`} stroke={WOOL[wool][0]} strokeWidth="4" strokeLinecap="round" fill="none" />
      ))}
    </svg>
  );
}

const cells = (chart: readonly string[], mark: string): string =>
  chart.flatMap((row, y) => [...row].map((c, x) => (c === mark ? `M${x * W} ${y * H}h${W}v${H}h-${W}z` : ''))).join('');

/** Turns a chart into knitting. `#` takes the first wool, `o` the second. */
function Chart({ chart, main, second, className, title }: Readonly<{ chart: readonly string[]; main: Wool; second?: Wool; className?: string; title?: string }>) {
  const width = Math.max(...chart.map((row) => row.length)) * W;
  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${chart.length * H}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      <path d={cells(chart, '#')} fill={`url(#wool-${main})`} />
      {second && <path d={cells(chart, 'o')} fill={`url(#wool-${second})`} />}
    </svg>
  );
}

const LETTERS: Record<string, string[]> = {
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  I: ['###', '.#.', '.#.', '.#.', '.#.', '.#.', '###'],
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  ' ': ['..', '..', '..', '..', '..', '..', '..'],
};

const WORDMARK = Array.from({ length: 7 }, (_, row) => [...'COLD WINDOW'].map((c) => LETTERS[c]?.[row] ?? '').join('.'));

/** The eight-petaled rose of Norwegian mittens. It looks like a snowflake, and it is knitted to keep hands warm. */
export const ROSE = [
  '...#.......#...',
  '...##.....##...',
  '...###...###...',
  '###.###.###.###',
  '.###.##.##.###.',
  '..###.#.#.###..',
  '...###...###...',
  '...............',
  '...###...###...',
  '..###.#.#.###..',
  '.###.##.##.###.',
  '###.###.###.###',
  '...###...###...',
  '...##.....##...',
  '...#.......#...',
];

export const Wordmark = () => <Chart className="wordmark" chart={WORDMARK} main="frost" title="Cold Window" />;
export const Rose = ({ wool = 'frost' }: Readonly<{ wool?: Wool }>) => <Chart className="rose" chart={ROSE} main={wool} />;

const PICTURES: Record<ThingId, string[]> = {
  fridge: [
    '..............',
    '...########...',
    '...#......#...',
    '...#.o....#...',
    '...#.o....#...',
    '...#......#...',
    '...########...',
    '...#......#...',
    '...#.o....#...',
    '...#.o....#...',
    '...#.o....#...',
    '...#......#...',
    '...#......#...',
    '...########...',
    '....#....#....',
    '..............',
  ],
  drinks: [
    '.........ooo..',
    '........o.....',
    '........o.....',
    '..##########..',
    '..#....o...#..',
    '..#.oo.o...#..',
    '..#.oo.o...#..',
    '..#....o.oo#..',
    '...#..o..oo#..',
    '...#..o...#...',
    '...#.oo...#...',
    '...#.oo...#...',
    '...#......#...',
    '....######....',
    '....######....',
    '..............',
  ],
  dairy: [
    '..............',
    '....######....',
    '...#......#...',
    '..#........#..',
    '.############.',
    '.#..........#.',
    '.#.oooooooo.#.',
    '.#.oooooooo.#.',
    '.#..........#.',
    '.#.##....##.#.',
    '.#.#.#..#.#.#.',
    '.#.#..##..#.#.',
    '.#.#......#.#.',
    '.#..........#.',
    '.############.',
    '..............',
  ],
  icecream: [
    '.....oooo.....',
    '....oooooo....',
    '...oooooooo...',
    '...oooooooo...',
    '..oooooooooo..',
    '..oooooooooo..',
    '..##########..',
    '...#.#..#.#...',
    '...##.##.##...',
    '....##..##....',
    '....#.##.#....',
    '.....#..#.....',
    '.....####.....',
    '......##......',
    '......##......',
    '..............',
  ],
  car: [
    '..............',
    '..............',
    '.....#####....',
    '....#.#...#...',
    '...#..#....#..',
    '...#..#....#..',
    '.############.',
    '#............#',
    '#o...........#',
    '#o...........#',
    '##############',
    '..###....###..',
    '..#o#....#o#..',
    '..###....###..',
    '..............',
    '..............',
  ],
  doors: [
    '..............',
    '...########...',
    '...#......#...',
    '...#.####.#...',
    '...#.#..#.#...',
    '...#.#..#.#...',
    '...#.####.#...',
    '...#.....o#...',
    '...#.....o#...',
    '...#.####.#...',
    '...#.#..#.#...',
    '...#.#..#.#...',
    '...#.####.#...',
    '...#......#...',
    '.############.',
    '..............',
  ],
  washing: [
    '..............',
    '....#####.....',
    '......#.......',
    '......#.......',
    '.##########...',
    '.###########..',
    '.##......####.',
    '..........###.',
    '..........###.',
    '..............',
    '...........o..',
    '..........ooo.',
    '..........ooo.',
    '...........o..',
    '..............',
    '..............',
  ],
  shop: [
    '..............',
    '##............',
    '.##...........',
    '..############',
    '..#.o.o.o.o.#.',
    '..#.o.o.o.o.#.',
    '...#o.o.o.o#..',
    '...#########..',
    '...#..........',
    '....#########.',
    '..............',
    '....##....##..',
    '....##....##..',
    '..............',
    '..............',
    '..............',
  ],
  floor: [
    '..............',
    '....ooooooo...',
    '....ooooooo...',
    '....#######...',
    '....#######...',
    '....#######...',
    '....#######...',
    '....#######...',
    '...########...',
    '..#########...',
    '.##########...',
    '.#########....',
    '.ooo#####.....',
    '.oooo##.......',
    '..ooo.........',
    '..............',
  ],
  draft: [
    '..............',
    '.......###....',
    '......#...#...',
    '..........#...',
    '..........#...',
    '.#########....',
    '..............',
    '.oooooooooo...',
    '...........o..',
    '...........o..',
    '........ooo...',
    '.#####........',
    '......#.......',
    '......#.......',
    '...###........',
    '..............',
  ],
};

/** A thing from the kitchen or the street, knitted in two colors on a patch. */
export const Picture = ({ id, inside }: Readonly<{ id: ThingId; inside: boolean }>) => (
  <Chart className="picture" chart={PICTURES[id]} main={inside ? 'frost' : 'night'} second={inside ? 'f30' : 'warm'} />
);

/** One large stitch: a day in the knitted record of the cycles. `outline` is a day that has not happened yet. */
export function Stitch({ wool, outline, label }: Readonly<{ wool: Wool; outline?: boolean; label: string }>): ReactNode {
  const [light, dark] = WOOL[wool];
  return (
    <svg className="stitch" viewBox="-.3 -.6 8.6 8.6" role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} focusable="false">
      <g fill={outline ? 'none' : light} stroke={dark} strokeWidth={outline ? 0.55 : 0.25} strokeDasharray={outline ? '1 .6' : undefined}>
        <path d={LEAF} />
        <path d={LEAF} transform={`matrix(-1 0 0 1 ${W} 0)`} />
      </g>
    </svg>
  );
}

/** The wool for air that feels this cold: mustard above the person's line, deeper blue the colder it gets. */
export function woolFor(feels: number, line: number): Wool {
  if (feels > line) return 'warm';
  const steps: readonly (readonly [number, Wool])[] = [
    [40, 'f40'],
    [30, 'f30'],
    [20, 'f20'],
    [10, 'f10'],
    [0, 'f0'],
    [-10, 'below0'],
    [-20, 'below10'],
  ];
  return steps.find(([from]) => feels >= from)?.[1] ?? 'below20';
}
