import { type View, viewBasis } from '../solid';
import type { P } from '../vec';
import { type P3, add3, dot3, mul3 } from '../vec3';

// Тело из кубиков — столбики на поле (specs/020-descriptive-geometry/plan.md). heights[y][x]: y = 0 — передний ряд, z — вверх.
// Виды — по ЕСКД: спереди, сверху (передний край — внизу), слева (передний край — справа); невидимые рёбра — пунктиром.

export type Heights = readonly (readonly number[])[];
export type ViewName = 'front' | 'top' | 'left';
export type Segment2 = readonly [P, P];

const sizeOf = (h: Heights) => ({ X: Math.max(...h.map((row) => row.length)), Y: h.length, Z: Math.max(0, ...h.flat()) });
const filled = (h: Heights, x: number, y: number, z: number) => z >= 0 && (h[y]?.[x] ?? 0) > z && x >= 0 && y >= 0;

/** Клетки в координатах вида: u — вправо, v — вверх, d — от зрителя (0 — ближе всех). */
function inView(h: Heights, view: ViewName) {
  const { X, Y, Z } = sizeOf(h);
  if (view === 'front') return { U: X, V: Z, D: Y, occ: (u: number, v: number, d: number) => filled(h, u, d, v) };
  if (view === 'top') return { U: X, V: Y, D: Z, occ: (u: number, v: number, d: number) => filled(h, u, v, Z - 1 - d) };
  return { U: Y, V: Z, D: X, occ: (u: number, v: number, d: number) => filled(h, d, Y - 1 - u, v) };
}

/** Ребро между четырьмя клетками — не на плоской грани. */
const crease = (a: boolean, b: boolean, c: boolean, d: boolean) => {
  const count = [a, b, c, d].filter(Boolean).length;
  return count === 1 || count === 3 || (count === 2 && a === d);
};

export interface DrawnView {
  lines: Segment2[];
  dashed: Segment2[];
  /** Ширина и высота вида в рёбрах кубика. */
  size: [number, number];
}

/** Вид тела: единичные отрезки, видимые и невидимые. */
export function viewOf(h: Heights, view: ViewName): DrawnView {
  const { U, V, D, occ } = inView(h, view);
  const lines: Segment2[] = [];
  const dashed: Segment2[] = [];
  // Ребро вдоль u на высоте v и ребро вдоль v на отметке u: соседние клетки — по другой оси и по глубине.
  for (const along of ['u', 'v'] as const) {
    const [first, second] = along === 'u' ? [U, V + 1] : [V, U + 1];
    for (let i = 0; i < first; i++)
      for (let j = 0; j < second; j++) {
        const cell = (side: number, d: number) => (along === 'u' ? occ(i, j - 1 + side, d) : occ(j - 1 + side, i, d));
        let exists = false;
        let seen = false;
        for (let k = 0; k <= D; k++) {
          if (!crease(cell(0, k - 1), cell(1, k - 1), cell(0, k), cell(1, k))) continue;
          exists = true;
          let covered = false;
          for (let d = 0; d < k && !covered; d++) covered = cell(0, d) && cell(1, d);
          if (!covered) seen = true;
        }
        if (!exists) continue;
        const segment: Segment2 = along === 'u' ? [[i, j], [i + 1, j]] : [[j, i], [j, i + 1]];
        (seen ? lines : dashed).push(segment);
      }
  }
  return { lines, dashed, size: [U, V] };
}

/** Изометрия: вид спереди справа сверху. */
export const ISOMETRIC: View = { yaw: -45, pitch: (Math.atan(1 / Math.SQRT2) * 180) / Math.PI };

/** В мировых координатах передний ряд — у y = 0, задние — дальше от зрителя. */
const blocked = (h: Heights, from: P3, toViewer: P3) => {
  for (let t = 0.02; t < 12; t += 0.02) {
    const [x, y, z] = add3(from, mul3(toViewer, t));
    const inside = (c: number) => Math.abs(c - Math.round(c)) > 1e-6;
    if (inside(x) && inside(y) && inside(z) && filled(h, Math.floor(x), Math.floor(y), Math.floor(z))) return true;
  }
  return false;
};

const flat = (p: P3): P => {
  const { right, up } = viewBasis(ISOMETRIC);
  return [dot3(p, right), dot3(p, up)];
};

/** Стрелка взгляда для вида спереди: из-за переднего ряда к середине его левого кубика, в координатах изометрии. */
export function frontArrow(h: Heights): Segment2[] {
  const x = h[0]!.findIndex((v) => v > 0);
  const target: P3 = [x + 0.5, 0, Math.min(h[0]![x]!, 2) / 2];
  const [tip, tail] = [flat(target), flat(add3(target, [0, -1.4, 0]))];
  const back = [tail[0] - tip[0], tail[1] - tip[1]];
  const size = 0.35 / Math.hypot(back[0]!, back[1]!);
  const head = (turn: number): P => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return [tip[0] + (back[0]! * c - back[1]! * s) * size, tip[1] + (back[0]! * s + back[1]! * c) * size];
  };
  return [
    [tail, tip],
    [head(0.45), tip],
    [head(-0.45), tip],
  ];
}

/** Видимые рёбра кубиков в изометрии — отрезки в координатах чертежа. */
export function isometric(h: Heights): Segment2[] {
  const { X, Y, Z } = sizeOf(h);
  const { toViewer } = viewBasis(ISOMETRIC);
  const out: Segment2[] = [];
  const axes: Array<[P3, number[]]> = [
    [[1, 0, 0], [X, Y + 1, Z + 1]],
    [[0, 1, 0], [X + 1, Y, Z + 1]],
    [[0, 0, 1], [X + 1, Y + 1, Z]],
  ];
  axes.forEach(([dir, [nx, ny, nz]], axis) => {
    for (let a = 0; a < nx!; a++)
      for (let b = 0; b < ny!; b++)
        for (let c = 0; c < nz!; c++) {
          const start: P3 = [a, b, c];
          // Четыре клетки вокруг ребра — по двум другим осям.
          const around = [0, 1].flatMap((s) =>
            [0, 1].map((t) => {
              const cell = [a, b, c];
              const [p, q] = [0, 1, 2].filter((k) => k !== axis);
              cell[p!]! -= s;
              cell[q!]! -= t;
              return filled(h, cell[0]!, cell[1]!, cell[2]!);
            }),
          );
          // На рисунке — рёбра каждого кубика на поверхности тела, не только изломы: так видно, сколько их.
          const count = around.filter(Boolean).length;
          if (count === 0 || count === 4) continue;
          const mid = add3(start, mul3(dir, 0.5));
          if (!blocked(h, mid, toViewer)) out.push([flat(start), flat(add3(start, dir))]);
        }
  });
  return out;
}

/** Видна ли в изометрии верхняя грань каждого столбика — тогда число кубиков видно по рисунку. */
export function topsVisible(h: Heights): boolean {
  const { toViewer } = viewBasis(ISOMETRIC);
  return h.every((row, y) => row.every((height, x) => height === 0 || !blocked(h, [x + 0.5, y + 0.5, height], toViewer)));
}

const frontHeights = (h: Heights) => {
  const { X } = sizeOf(h);
  return Array.from({ length: X }, (_, x) => Math.max(0, ...h.map((row) => row[x] ?? 0)));
};
const leftHeights = (h: Heights) => h.map((row) => Math.max(0, ...row));

const drawing = (h: Heights, view: ViewName) => JSON.stringify(viewOf(h, view));

/** Рёбра вида вдоль u на отметке x: на видах спереди и сверху они зависят только от столбца x. */
function columnPart(h: Heights, x: number): string {
  const along = (segments: readonly Segment2[]) => segments.filter(([a, b]) => a[1] === b[1] && a[0] === x).join(';');
  return (['front', 'top'] as const).map((view) => viewOf(h, view)).map(({ lines, dashed }) => `${along(lines)}|${along(dashed)}`).join('/');
}

/** Тела с тем же следом сверху, у которых каждый столбец даёт те же рёбра видов спереди и сверху, что у h. */
function* bodiesLike(h: Heights): Generator<Heights> {
  const front = frontHeights(h);
  const body = h.map((row) => [...row]);
  // Столбцы перебираются по отдельности, потом — их сочетания: иначе тел слишком много.
  const options = front.map((top, x) => {
    const rows = h.flatMap((row, y) => ((row[x] ?? 0) > 0 ? [y] : []));
    const want = columnPart(h, x);
    const found: number[][] = [];
    const walk = (i: number): void => {
      if (i === rows.length) {
        if (columnPart(body, x) === want) found.push(rows.map((y) => body[y]![x]!));
        return;
      }
      for (let v = 1; v <= top; v++) {
        body[rows[i]!]![x] = v;
        walk(i + 1);
      }
    };
    walk(0);
    rows.forEach((y) => (body[y]![x] = h[y]![x]!));
    return { rows, found };
  });
  function* combine(x: number): Generator<Heights> {
    if (x === options.length) {
      yield body;
      return;
    }
    const { rows, found } = options[x]!;
    for (const heights of found) {
      rows.forEach((y, k) => (body[y]![x] = heights[k]!));
      yield* combine(x + 1);
    }
  }
  yield* combine(0);
}

/** Вид слева однозначен по чертежам вида спереди и вида сверху: перебором всех тел с теми же двумя видами. */
export function leftIsUnique(h: Heights): boolean {
  const [front, top, left] = [drawing(h, 'front'), drawing(h, 'top'), drawing(h, 'left')];
  for (const other of bodiesLike(h)) {
    if (drawing(other, 'front') === front && drawing(other, 'top') === top && drawing(other, 'left') !== left) return false;
  }
  return true;
}

/** Число кубиков однозначно по трём видам: перебором всех столбиков, согласных с видами спереди и слева и следом сверху. */
export function countIsUnique(h: Heights): boolean {
  const [front, left] = [frontHeights(h), leftHeights(h)];
  const cells = h.flatMap((row, y) => row.flatMap((height, x) => (height > 0 ? [[x, y] as const] : [])));
  const counts = new Set<number>();
  const pick = new Array<number>(cells.length).fill(0);
  const walk = (i: number): void => {
    if (counts.size > 1) return;
    if (i === cells.length) {
      const body = h.map((row) => row.map(() => 0));
      cells.forEach(([x, y], k) => (body[y]![x] = pick[k]!));
      const [f, l] = [frontHeights(body), leftHeights(body)];
      if (f.every((v, k) => v === front[k]) && l.every((v, k) => v === left[k])) counts.add(pick.reduce((s, v) => s + v, 0));
      return;
    }
    const [x, y] = cells[i]!;
    for (let v = 1; v <= Math.min(front[x]!, left[y]!); v++) {
      pick[i] = v;
      walk(i + 1);
    }
  };
  walk(0);
  return counts.size === 1;
}

export const countOf = (h: Heights) => h.flat().reduce((s, v) => s + v, 0);
