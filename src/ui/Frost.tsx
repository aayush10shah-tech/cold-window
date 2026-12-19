import { useEffect, useRef } from 'react';
import { dice } from '../engine/dice';

/** One straight piece of an ice crystal. `born` is the moment it froze, counted in steps. */
export interface Crystal {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  depth: 0 | 1 | 2;
  born: number;
}

interface Tip {
  x: number;
  y: number;
  angle: number;
  bend: number;
  /** How much further it may grow. */
  left: number;
  depth: 0 | 1 | 2;
  id: number;
  parent: number;
  steps: number;
}

const CELL = 2.6;
const STEP = [3.4, 2.7, 2.4] as const;
const LEAN = Math.PI / 3; // ice branches at 60 degrees

/**
 * Frost on a window grows in from the cold frame, as ferns: stems with side branches at 60 degrees, and smaller
 * branches on those. All tips grow at the same time, and a tip stops where the ice of another branch already is.
 * The same pane always gets the same frost. With `open`, a patch in the middle stays free for the numbers, as if
 * someone had wiped it.
 */
export function growFrost(width: number, height: number, level: number, seed: number, open = true): Crystal[] {
  const random = dice(seed);
  const out: Crystal[] = [];
  const columns = Math.ceil(width / CELL);
  const taken = new Int32Array(columns * Math.ceil(height / CELL));
  const [openX, openY] = [Math.max(25, width * 0.35), Math.max(20, height * 0.29)];
  const free = (x: number, y: number) => x > 0 && y > 0 && x < width && y < height && (!open || ((x - width / 2) / openX) ** 2 + ((y - height / 2) / openY) ** 2 > 1);
  const cell = (x: number, y: number) => Math.floor(y / CELL) * columns + Math.floor(x / CELL);

  const around = 2 * (width + height);
  const stems = Math.round(around / 17);
  const reach = Math.hypot(width, height) * 0.5 * level;
  let ids = 0;
  let tips = Array.from({ length: stems }, (_, i): Tip | null => {
    const at = ((i + 0.15 + 0.7 * random()) / stems) * around;
    const onSide = at % (width + height);
    const [x, y, inward] = onSide < width ? [onSide, 0, Math.PI / 2] : [width, onSide - width, Math.PI];
    const far = at >= width + height; // the other two sides are the same, turned around
    const corner = Math.min(Math.hypot(x, y), Math.hypot(x - width, y), Math.hypot(x - width, y - height)) / Math.min(width, height);
    const lean = (random() - 0.5) * 1.3;
    // Light frost sits in the corners.
    const length = reach * (0.45 + 0.75 * random()) * (level < 0.7 ? Math.max(0, 1.5 - 4 * corner) : 1);
    if (length < 4) return null;
    return {
      x: far ? width - x : x,
      y: far ? height - y : y,
      angle: inward + lean + (far ? Math.PI : 0),
      bend: (random() - 0.5) * 0.09,
      left: length,
      depth: 0,
      id: ++ids,
      parent: 0,
      steps: 0,
    };
  }).filter((t): t is Tip => t !== null);

  for (let born = 0; tips.length > 0; born++) {
    const next: Tip[] = [];
    for (const t of tips) {
      const step = STEP[t.depth];
      const [x, y] = [t.x + Math.cos(t.angle) * step, t.y + Math.sin(t.angle) * step];
      const inside = free(x, y);
      const owner = inside ? (taken[cell(x, y)] ?? 0) : 0;
      if (t.steps > 0 && (!inside || (owner !== 0 && owner !== t.id && (owner !== t.parent || t.steps > 1)))) continue;
      out.push({ x1: t.x, y1: t.y, x2: x, y2: y, depth: t.depth, born });
      if (inside) taken[cell(x, y)] = t.id;
      const grown: Tip = { ...t, x, y, angle: t.angle + t.bend, left: t.left - step, steps: t.steps + 1 };
      if (grown.left > 0) next.push(grown);
      if (t.depth === 2 || grown.left < 3 || (t.depth === 1 && t.steps % 2 === 0)) continue;
      for (const side of [-1, 1]) {
        const left = grown.left * (t.depth === 0 ? 0.62 : 0.5) * (0.8 + random() * 0.4);
        next.push({ x, y, angle: grown.angle + side * LEAN, bend: t.bend * 0.5 - side * 0.03, left, depth: t.depth === 0 ? 1 : 2, id: ++ids, parent: t.id, steps: 0 });
      }
    }
    tips = next;
  }
  return out;
}

/** From wide and faint to thin and bright. The first is the haze around the ice. */
const PENS = [
  { depths: [0, 1, 2], width: 7, color: 'rgba(214,234,245,.09)' },
  { depths: [2], width: 0.9, color: 'rgba(255,255,255,.72)' },
  { depths: [1], width: 1.15, color: 'rgba(255,255,255,.88)' },
  { depths: [0], width: 1.7, color: '#fff' },
];

function draw(context: CanvasRenderingContext2D, crystals: readonly Crystal[]): void {
  for (const pen of PENS) {
    context.beginPath();
    for (const c of crystals) {
      if (!pen.depths.includes(c.depth)) continue;
      context.moveTo(c.x1, c.y1);
      context.lineTo(c.x2, c.y2);
    }
    context.lineWidth = pen.width;
    context.strokeStyle = pen.color;
    context.stroke();
  }
}

const GROWS = 1300;
const MELTS = 700;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Frost on one pane. It grows in when the level rises and melts when it falls. */
export function Frost({ level, seed, open = true }: Readonly<{ level: number; seed: number; open?: boolean }>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const before = useRef(0);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return undefined;
    let frame = 0;
    const size = () => ({ width: element.clientWidth, height: element.clientHeight });

    const fit = () => {
      const { width, height } = size();
      const scale = Math.min(3, window.devicePixelRatio || 1);
      element.width = Math.round(width * scale);
      element.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      context.lineCap = 'round';
      return growFrost(width, height, level, seed, open);
    };

    const grow = (crystals: readonly Crystal[]) => {
      const last = crystals[crystals.length - 1]?.born ?? 0;
      let began = 0;
      let drawn = 0;
      const tick = (time: number) => {
        began ||= time;
        const reached = last * Math.min(1, (time - began) / GROWS);
        let next = drawn;
        while (next < crystals.length && (crystals[next]?.born ?? 0) <= reached) next++;
        draw(context, crystals.slice(drawn, next));
        drawn = next;
        if (drawn < crystals.length) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    const melt = (after: () => void) => {
      const { width, height } = size();
      const random = dice(seed + 99);
      const drops = Array.from({ length: 26 }, () => ({ x: random() * width, y: random() * height, size: 8 + random() * width * 0.4 }));
      let began = 0;
      const tick = (time: number) => {
        began ||= time;
        const part = Math.min(1, (time - began) / MELTS);
        context.save();
        context.globalCompositeOperation = 'destination-out';
        for (const d of drops) {
          context.beginPath();
          context.arc(d.x, d.y, d.size * part, 0, Math.PI * 2);
          context.fill();
        }
        context.restore();
        if (part < 1) frame = requestAnimationFrame(tick);
        else after();
      };
      frame = requestAnimationFrame(tick);
    };

    const falling = level < before.current;
    before.current = level;
    if (still()) draw(context, fit());
    else if (falling) melt(() => grow(fit()));
    else grow(fit());

    // A pane that changes size is drawn again at once, without growing.
    let { width } = size();
    const observer = new ResizeObserver(() => {
      if (size().width === width) return;
      width = size().width;
      cancelAnimationFrame(frame);
      draw(context, fit());
    });
    observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [level, seed, open]);

  return <canvas ref={canvas} className="frost" aria-hidden="true" />;
}
