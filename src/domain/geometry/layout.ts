import { type Figure, type FigurePart, allPoints, lengthEnds, pointNames, pointsOf, resolve } from './figure';
import { type P, add, angleAt, between, centroid, direction, dist, dot, middle, mul, normal, polar, sub, unit } from './vec';

// Чертёж в точках экрана: линии, знаки и подписи, которые не задевают линий и друг друга
// (specs/018-school-geometry/research.md, R5). Дальше y — вниз, как на экране.

export const FIELD = { width: 320, height: 240 } as const;
/** Поля чертежа: если подписи не помещаются, фигура становится меньше. */
const PADS = [24, 34, 46, 60];
const TEXT = 15;
const ASK_TEXT = 17;
/** Средняя ширина знака в долях размера — с запасом. */
const CHAR = 0.62;
const GAP = 3;

/** Подпись измерения; у искомого — ещё и значение, которое его заменит. */
export interface LabelRequest {
  name: string;
  text: string;
  value?: string;
  /** Место подписи без измерения — «?» в рамке ответа-чертежа (фича 020). */
  at?: P;
}

export interface Stroke {
  kind: 'line' | 'dashed' | 'mark' | 'dimension' | 'extra' | 'extraMark' | 'link' | 'slot' | 'answer' | 'answerDashed';
  d: string;
}

export interface Label {
  kind: 'point' | 'given' | 'ask' | 'extra' | 'note';
  text: string;
  value?: string;
  at: P;
  width: number;
  height: number;
}

export interface Layout {
  fill: string | null;
  strokes: readonly Stroke[];
  labels: readonly Label[];
  /** Всё, чего подписи не должны касаться, — для проверки. */
  obstacles: readonly Segment[];
  /** Поле, с которым всё поместилось. */
  pad: number;
}

export type Segment = readonly [P, P];

type Box = Pick<Label, 'at' | 'width' | 'height'>;

interface Candidate {
  at: P;
  /** Выносная линия, если подпись ставится с ней. */
  segments?: readonly Segment[];
  /** Между отрезком и выносной линией не должно быть других линий: иначе непонятно, к чему она. */
  sight?: readonly Segment[];
}

interface Item {
  label: Omit<Label, 'at'>;
  candidates: readonly Candidate[];
}

const round = (n: number) => Math.round(n * 10) / 10;
const point = (p: P) => `${round(p[0])} ${round(p[1])}`;
const polyline = (points: readonly P[]) => `M${points.map(point).join('L')}`;

const boxesTouch = (a: Box, b: Box) =>
  Math.abs(a.at[0] - b.at[0]) * 2 < a.width + b.width && Math.abs(a.at[1] - b.at[1]) * 2 < a.height + b.height;

/** Отрезок проходит через прямоугольник (Лян — Барски). */
function crossesBox({ at, width, height }: Box, [a, b]: Segment): boolean {
  let [from, to] = [0, 1];
  for (const axis of [0, 1] as const) {
    const half = (axis === 0 ? width : height) / 2;
    const [start, delta] = [a[axis] - at[axis], b[axis] - a[axis]];
    if (Math.abs(delta) < 1e-9) {
      if (Math.abs(start) >= half) return false;
      continue;
    }
    const [t1, t2] = [(-half - start) / delta, (half - start) / delta];
    from = Math.max(from, Math.min(t1, t2));
    to = Math.min(to, Math.max(t1, t2));
    if (from >= to) return false;
  }
  return true;
}

function segmentsCross([a, b]: Segment, [c, d]: Segment): boolean {
  const side = (p: P, q: P, r: P) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

/** На сколько прямоугольник выступает от своего центра в направлении n. */
const reach = ({ width, height }: Pick<Box, 'width' | 'height'>, n: P) => (Math.abs(n[0]) * width + Math.abs(n[1]) * height) / 2;

const plain = (text: string) => text.replace(/√\{(.+?)\}/g, '√$1');
const widthOf = (text: string, size: number) => Math.max(1, plain(text).length) * size * CHAR;

/** Дуга окружности ломаной — для препятствий. */
const arcPoints = (c: P, r: number, from: number, to: number): P[] => {
  const n = Math.max(2, Math.ceil(Math.abs(to - from) / 12));
  return Array.from({ length: n + 1 }, (_, i) => polar(from + ((to - from) * i) / n, r, c));
};
const chain = (points: readonly P[]): Segment[] => points.slice(1).map((p, i) => [points[i]!, p]);

/** Поворот от a к b, от −180 до 180. */
const turn = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

interface Scene {
  figure: Figure;
  /** Из координат фигуры — на экран. */
  project: (p: P) => P;
  scale: number;
  strokes: Stroke[];
  obstacles: Segment[];
  /** Линии и окружности без знаков. */
  lines: Segment[];
}

/** Поле фигуры, общее для всех поворотов: центр и радиус в координатах чертежа (фича 019). */
export interface Frame {
  center: P;
  radius: number;
}

function projection(figure: Figure, pad: number, frame?: Frame): Pick<Scene, 'project' | 'scale'> {
  const points = allPoints(figure);
  const circles = [...(figure.circles ?? []), ...(figure.extra?.circles ?? [])];
  const parts = [figure, figure.extra, figure.answer];
  const all = [
    ...Object.values(points),
    ...circles.flatMap(({ center, r }) => {
      const c = points[center]!;
      return [add(c, [r, r]), sub(c, [r, r])];
    }),
    ...parts.flatMap((part) => (part?.curves ?? []).flatMap((c) => c.points)),
    ...parts.flatMap((part) => (part?.slots ?? []).flat()),
    ...(figure.notes ?? []).map((n) => n.at),
  ];
  const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
  const [left, right, bottom, top] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = frame
    ? (Math.min(FIELD.width, FIELD.height) / 2 - pad) / frame.radius
    : Math.min((FIELD.width - 2 * pad) / (right - left || 1), (FIELD.height - 2 * pad) / (top - bottom || 1));
  const center: P = frame?.center ?? [(left + right) / 2, (bottom + top) / 2];
  return {
    scale,
    project: (p) => [FIELD.width / 2 + (p[0] - center[0]) * scale, FIELD.height / 2 - (p[1] - center[1]) * scale],
  };
}

const circlePath = (c: P, r: number) =>
  `M${point([c[0] - r, c[1]])}A${round(r)} ${round(r)} 0 1 0 ${point([c[0] + r, c[1]])}A${round(r)} ${round(r)} 0 1 0 ${point([c[0] - r, c[1]])}Z`;

/** Стадия чертежа: данное, построения разбора, ответ-чертёж. */
type Stage = 'main' | 'extra' | 'answer';

/** Линии, окружности и знаки одной стадии. */
function drawPart(scene: Scene, part: FigurePart, stage: Stage): void {
  const { figure, project, scale, strokes, obstacles, lines } = scene;
  const extra = stage === 'extra';
  const at = (path: string) => pointsOf(figure, path).map(project);
  const draw = (kind: Stroke['kind'], points: readonly P[]) => {
    strokes.push({ kind, d: polyline(points) });
    // Ответ-чертёж появляется вместо «?» в рамке: подписям он не мешает.
    if (stage !== 'answer') obstacles.push(...chain(points));
  };
  const kindOf = (dashed: boolean): Stroke['kind'] =>
    stage === 'answer' ? (dashed ? 'answerDashed' : 'answer') : extra ? 'extra' : dashed ? 'dashed' : 'line';
  const mark = extra ? 'extraMark' : 'mark';
  const stroke = (points: readonly P[], dashed: boolean) => {
    draw(kindOf(dashed), points);
    if (stage !== 'answer') lines.push(...chain(points));
  };
  for (const line of part.lines ?? []) stroke(at(line), false);
  for (const line of part.dashed ?? []) stroke(at(line), true);
  for (const curve of part.curves ?? []) stroke(curve.points.map(project), !!curve.dashed);
  for (const line of part.thin ?? []) draw('link', at(line));
  for (const [low, high] of part.slots ?? []) {
    const [a, b] = [project(low), project(high)];
    draw('slot', [a, [b[0], a[1]], b, [a[0], b[1]], a]);
  }
  for (const { center, r } of part.circles ?? []) {
    const c = at(center)[0]!;
    strokes.push({ kind: extra ? 'extra' : 'line', d: circlePath(c, r * scale) });
    obstacles.push(...chain(arcPoints(c, r * scale, 0, 360)));
    lines.push(...chain(arcPoints(c, r * scale, 0, 360)));
  }
  for (const corner of part.right ?? []) {
    const [a, v, b] = at(corner) as [P, P, P];
    const size = Math.min(10, dist(a, v) / 3, dist(b, v) / 3);
    const [p, q] = [mul(unit(sub(a, v)), size), mul(unit(sub(b, v)), size)];
    draw(mark, [add(v, p), add(v, add(p, q)), add(v, q)]);
  }
  part.equal?.forEach((group, i) => {
    for (const side of group) {
      const [a, b] = at(side) as [P, P];
      const [along, across] = [unit(sub(b, a)), mul(normal(unit(sub(b, a))), 5)];
      for (let n = 0; n <= i; n++) {
        const c = add(middle(a, b), mul(along, (n - i / 2) * 4));
        draw(mark, [add(c, across), sub(c, across)]);
      }
    }
  });
  part.parallel?.forEach((group, i) => {
    const ticked = new Set((part.equal ?? []).flat());
    const first = at(group[0]!) as [P, P];
    for (const side of group) {
      const [a, b] = at(side) as [P, P];
      // Стрелки всех прямых группы смотрят в одну сторону.
      const along = mul(unit(sub(b, a)), dot(sub(b, a), sub(first[1], first[0])) < 0 ? -1 : 1);
      for (let n = 0; n <= i; n++) {
        const tip = add(between(a, b, ticked.has(side) ? 0.35 : 0.5), mul(along, 4 + n * 5));
        const back = sub(tip, mul(along, 6));
        draw(mark, [add(back, mul(normal(along), 4)), tip, sub(back, mul(normal(along), 4))]);
      }
    }
  });
}

interface AngleMark {
  corner: string;
  count: number;
  extra: boolean;
}

/** Дуги углов: подписанные и равные. Возвращает, на каком расстоянии от вершины начинается место подписи. */
function drawAngles(scene: Scene, labels: readonly LabelRequest[]): Map<string, number> {
  const { figure, project, strokes, obstacles } = scene;
  const marks: AngleMark[] = [];
  const groups = [...(figure.equalAngles ?? []).map((g) => [g, false] as const), ...(figure.extra?.equalAngles ?? []).map((g) => [g, true] as const)];
  groups.forEach(([group, extra], i) => group.forEach((corner) => marks.push({ corner, count: i + 1, extra })));
  for (const { name } of labels) {
    const full = resolve(figure, name);
    const corner = full.slice(1);
    const same = (m: AngleMark) => sameCorner(m.corner, corner);
    if (full.startsWith('∠') && !marks.some(same)) marks.push({ corner, count: 1, extra: false });
  }
  const radius = new Map<string, number>();
  const used = new Map<string, number>();
  for (const { corner, count, extra } of marks) {
    const [a, v, b] = pointsOf(figure, corner).map(project) as [P, P, P];
    const size = angleAt(a, v, b);
    const vertex = pointNames(corner)[1]!;
    const level = used.get(vertex) ?? 0;
    used.set(vertex, level + 1);
    const r = (size < 30 ? 28 : size < 60 ? 22 : 17) + level * 5;
    const from = direction(sub(a, v));
    const to = from + turn(from, direction(sub(b, v)));
    for (let n = 0; n < count; n++) {
      const points = arcPoints(v, r + n * 3.5, from, to);
      strokes.push({ kind: extra ? 'extraMark' : 'mark', d: polyline(points) });
      obstacles.push(...chain(points));
    }
    radius.set(corner, r + (count - 1) * 3.5);
  }
  return radius;
}

const sameCorner = (one: string, other: string) => {
  const [a, b] = [pointNames(one), pointNames(other)];
  return a[1] === b[1] && ((a[0] === b[0] && a[2] === b[2]) || (a[0] === b[2] && a[2] === b[0]));
};

/** Закрашенная область: путь и проверка, что точка внутри. */
function fillShape({ figure, project, scale }: Scene, name: string): { d: string; inside: (p: P) => boolean; center: P } {
  const [, kind, path] = /^(\w+)\((.+)\)$/.exec(name)!;
  const names = pointNames(path!);
  const circles = (center: string) =>
    (figure.circles ?? []).filter((c) => c.center === center).map((c) => c.r * scale).sort((a, b) => b - a);
  if (kind === 'sector') {
    const [a, c, b] = pointsOf(figure, path!).map(project) as [P, P, P];
    const from = direction(sub(a, c));
    const sweep = turn(from, direction(sub(b, c)));
    const r = circles(names[1]!)[0]!;
    return {
      d: `${polyline([c, ...arcPoints(c, r, from, from + sweep)])}Z`,
      center: polar(from + sweep / 2, r / 2, c),
      inside: (p) => dist(p, c) < r && Math.abs(turn(from + sweep / 2, direction(sub(p, c)))) < Math.abs(sweep) / 2,
    };
  }
  if (names.length === 1) {
    const c = project(pointsOf(figure, path!)[0]!);
    const [r = 0, inner = 0] = circles(path!);
    const ring = kind === 'ring';
    return {
      d: ring ? circlePath(c, r) + circlePath(c, inner) : circlePath(c, r),
      center: ring ? add(c, [0, (r + inner) / 2]) : c,
      inside: (p) => dist(p, c) < r && (!ring || dist(p, c) > inner),
    };
  }
  const points = pointsOf(figure, path!).map(project);
  return {
    d: `${polyline(points)}Z`,
    center: centroid(points),
    inside: (p) =>
      points.reduce((odd, a, i) => {
        const b = points[(i + 1) % points.length]!;
        const crosses = a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0];
        return crosses ? !odd : odd;
      }, false),
  };
}

const STEPS = [0, 15, -15, 30, -30, 45, -45, 60, -60, 80, -80, 100, -100, 125, -125, 150, -150, 180];

/** Имя точки: сначала — в самый широкий просвет между линиями. */
function pointItem(scene: Scene, name: string, kind: Label['kind']): Item {
  const { figure, project, scale } = scene;
  const points = allPoints(figure);
  const at = project(points[name]!);
  const directions: number[] = [];
  const paths = [figure, figure.extra].flatMap((part) => [...(part?.lines ?? []), ...(part?.dashed ?? []), ...(part?.thin ?? [])]);
  for (const line of paths) {
    for (const [a, b] of chain(pointsOf(figure, line).map(project))) {
      if (Math.abs(dist(a, at) + dist(at, b) - dist(a, b)) > 0.01) continue;
      for (const end of [a, b]) if (dist(end, at) > 0.5) directions.push(direction(sub(end, at)));
    }
  }
  for (const { center, r } of [...(figure.circles ?? []), ...(figure.extra?.circles ?? [])]) {
    const c = project(points[center]!);
    if (Math.abs(dist(c, at) - r * scale) > 0.5) continue;
    const inward = direction(sub(c, at));
    directions.push(inward, inward + 80, inward - 80);
  }
  const sorted = [...new Set(directions.map((d) => Math.round((((d % 360) + 360) % 360) * 10) / 10))].sort((a, b) => a - b);
  let best = { middle: 60, width: 0 };
  sorted.forEach((d, i) => {
    const next = sorted[i + 1] ?? sorted[0]! + 360;
    if (next - d > best.width) best = { middle: (d + next) / 2, width: next - d };
  });
  const label = { kind, text: name, width: widthOf(name, TEXT), height: TEXT };
  const candidates = [0, 3, 7].flatMap((more) =>
    STEPS.map((step): Candidate => {
      const n = polar(best.middle + step);
      return { at: add(at, mul(n, reach(label, n) + GAP + more)) };
    }),
  );
  return { label, candidates };
}

/** Подпись измерения: у длины — рядом с отрезком, у угла — внутри него, у площади — внутри фигуры. */
function measureItem(scene: Scene, request: LabelRequest, radius: Map<string, number>): Item {
  const { figure, project } = scene;
  const size = request.value === undefined ? TEXT : ASK_TEXT;
  const label = {
    kind: request.value === undefined ? ('given' as const) : ('ask' as const),
    text: plain(request.text),
    ...(request.value === undefined ? {} : { value: plain(request.value) }),
    width: Math.max(widthOf(request.text, size), widthOf(request.value ?? '', size)),
    height: size,
  };
  if (request.at) {
    const at = project(request.at);
    return { label, candidates: [0, 6, 12].flatMap((r) => STEPS.map((step): Candidate => ({ at: r === 0 ? at : polar(step, r, at) }))) };
  }
  const full = resolve(figure, request.name);

  if (full.startsWith('∠')) {
    const corner = full.slice(1);
    const [a, v, b] = pointsOf(figure, corner).map(project) as [P, P, P];
    const from = direction(sub(a, v));
    const sweep = turn(from, direction(sub(b, v)));
    const start = [...radius].find(([c]) => sameCorner(c, corner))?.[1] ?? 0;
    const candidates = [0, 4, 8, 13, 19, 26, 34, 43, 53].flatMap((more) =>
      [0.5, 0.4, 0.6, 0.3, 0.7].map((t): Candidate => {
        const n = polar(from + sweep * t);
        return { at: add(v, mul(n, start + 1 + reach(label, n) + more)) };
      }),
    );
    return { label, candidates };
  }

  const ends = lengthEnds(full);
  if (ends) return { label, candidates: lengthCandidates(scene, full, ends, label) };

  const [, kind, path] = /^(\w+)\((.+)\)$/.exec(full)!;
  if (kind === 'C' || kind === 'arc') {
    const [a, c, b] = kind === 'C' ? [null, project(pointsOf(figure, path!)[0]!), null] : (pointsOf(figure, path!).map(project) as [P, P, P]);
    const r = (figure.circles ?? []).find((x) => x.center === (kind === 'C' ? path : pointNames(path!)[1]))!.r * scene.scale;
    const from = a ? direction(sub(a, c)) : 0;
    const sweep = a && b ? turn(from, direction(sub(b, c))) : 360;
    const at = (t: number): Candidate => {
      const n = polar(from + sweep * t);
      return { at: add(c, mul(n, r + GAP + reach(label, n))) };
    };
    return { label, candidates: [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9].map(at) };
  }

  const { inside, center } = fillShape(scene, kind === 'P' ? `S(${path})` : full);
  const grid: P[] = [];
  for (let x = 8; x < FIELD.width; x += 8) for (let y = 8; y < FIELD.height; y += 8) if (inside([x, y])) grid.push([x, y]);
  grid.sort((p, q) => dist(p, center) - dist(q, center));
  return { label, candidates: [...(inside(center) ? [center] : []), ...grid].map((at) => ({ at })) };
}

function lengthCandidates(scene: Scene, name: string, ends: [string, string], box: Pick<Box, 'width' | 'height'>): Candidate[] {
  const { figure, project } = scene;
  const points = allPoints(figure);
  const [a, b] = pointsOf(figure, name).map(project) as [P, P];
  const size = dist(a, b);
  const center = centroid(Object.values(points).map(project));
  const out = normal(unit(sub(b, a)));
  const n = dot(out, sub(middle(a, b), center)) >= 0 ? out : mul(out, -1);
  const split = Object.entries(points).some(([other, p]) => {
    const q = project(p);
    return !ends.includes(other) && dist(q, a) > 2 && dist(q, b) > 2 && dist(a, q) + dist(q, b) - size < 0.05;
  });
  if (!split) {
    return [n, mul(n, -1)].flatMap((side) =>
      [0, 3, 6].flatMap((more) =>
        [0.5, 0.42, 0.58, 0.34, 0.66, 0.27, 0.73, 0.2, 0.8].map((t): Candidate => ({
          at: add(between(a, b, t), mul(side, reach(box, side) + GAP + more)),
        })),
      ),
    );
  }
  return [12, 18, 24, 30, 36, 42].flatMap((offset) =>
    [n, mul(n, -1)].map((side): Candidate => {
      const [p, q] = [add(a, mul(side, offset)), add(b, mul(side, offset))];
      const cap = mul(side, 3.5);
      return {
        at: add(middle(p, q), mul(side, reach(box, side) + GAP)),
        segments: [
          [p, q],
          [add(p, cap), sub(p, cap)],
          [add(q, cap), sub(q, cap)],
        ],
        // Начало чуть в стороне от отрезка: иначе погрешность «пересекает» сам отрезок.
        sight: [
          [add(a, mul(side, 1.5)), p],
          [add(middle(a, b), mul(side, 1.5)), middle(p, q)],
          [add(b, mul(side, 1.5)), q],
        ],
      };
    }),
  );
}

const inField = ({ at, width, height }: Box) =>
  at[0] - width / 2 >= 1 && at[0] + width / 2 <= FIELD.width - 1 && at[1] - height / 2 >= 1 && at[1] + height / 2 <= FIELD.height - 1;

/** lines — сами линии фигуры, без знаков: только они мешают видеть, к чему выносная линия. */
function placeAll(
  items: readonly Item[],
  obstacles: readonly Segment[],
  lines: readonly Segment[],
  lenient: boolean,
): { labels: Label[]; segments: Segment[][] } | null {
  let order = items.map((_, i) => i);
  for (let round = 0; round < 8; round++) {
    const placed = new Map<number, Candidate>();
    const fits = (box: Box, segments: readonly Segment[], sight: readonly Segment[]) => {
      if (!inField(box) || obstacles.some((s) => crossesBox(box, s))) return false;
      if (segments.some((s) => obstacles.some((o) => segmentsCross(s, o)))) return false;
      if (sight.some((s) => lines.some((o) => segmentsCross(s, o)))) return false;
      if (segments.some(([p, q]) => [p, q].some((e) => e[0] < 1 || e[1] < 1 || e[0] > FIELD.width - 1 || e[1] > FIELD.height - 1))) return false;
      for (const [i, other] of placed) {
        const otherBox = { ...items[i]!.label, at: other.at };
        if (boxesTouch(box, otherBox) || segments.some((s) => crossesBox(otherBox, s))) return false;
        if (other.segments?.some((s) => crossesBox(box, s) || segments.some((o) => segmentsCross(s, o)))) return false;
      }
      return true;
    };
    const stuck = order.find((i) => {
      const { label, candidates } = items[i]!;
      const found =
        candidates.find((c) => fits({ ...label, at: c.at }, c.segments ?? [], c.sight ?? [])) ??
        // Пока фигуру поворачивают, подпись ставится и там, где налезает: лучше так, чем без неё.
        (lenient ? (candidates.find((c) => inField({ ...label, at: c.at })) ?? candidates[0]) : undefined);
      if (found) placed.set(i, found);
      return !found;
    });
    if (stuck === undefined) {
      return {
        labels: items.map(({ label }, i) => ({ ...label, at: placed.get(i)!.at })),
        segments: items.map((_, i) => [...(placed.get(i)!.segments ?? [])]),
      };
    }
    if (order[0] === stuck) return null;
    order = [stuck, ...order.filter((i) => i !== stuck)];
  }
  return null;
}

const isNamed = (name: string) => /^[A-Z]/.test(name);

export interface LayoutOptions {
  /** Поле объёмной фигуры: масштаб не меняется при повороте. */
  frame?: Frame;
  /** Поля чертежа по очереди; при повороте — одно, то же, что в исходном виде. */
  pads?: readonly number[];
  /** Не отказываться, если подписи налезают (поворот). */
  lenient?: boolean;
}

/** null — подписи не помещаются: задаче нужны другие числа. */
export function layoutFigure(
  figure: Figure,
  requests: readonly LabelRequest[],
  { frame, pads = PADS, lenient = false }: LayoutOptions = {},
): Layout | null {
  for (const pad of pads) {
    const scene: Scene = { figure, ...projection(figure, pad, frame), strokes: [], obstacles: [], lines: [] };
    const project = scene.project;
    drawPart(scene, figure, 'main');
    if (figure.extra) drawPart(scene, figure.extra, 'extra');
    if (figure.answer) drawPart(scene, figure.answer, 'answer');
    const radius = drawAngles(scene, requests);
    const measured = requests.map((request) => measureItem(scene, request, radius));
    const angles = measured.filter((_, i) => !requests[i]!.at && resolve(figure, requests[i]!.name).startsWith('∠'));
    const notes = (figure.notes ?? []).map(({ text, at }): Item => {
      const label = { kind: 'note' as const, text, width: widthOf(text, TEXT), height: TEXT };
      return { label, candidates: [0, 5, 9].flatMap((r) => STEPS.map((step) => ({ at: r === 0 ? project(at) : polar(step, r, project(at)) }))) };
    });
    const items = [
      ...angles,
      ...measured.filter((item) => !angles.includes(item)),
      ...notes,
      ...Object.keys(figure.points).filter(isNamed).map((name) => pointItem(scene, name, 'point')),
      ...Object.keys(figure.extra?.points ?? {}).filter(isNamed).map((name) => pointItem(scene, name, 'extra')),
    ];
    const placed = placeAll(items, scene.obstacles, scene.lines, lenient);
    if (!placed) continue;
    const dimensions = placed.segments.flat();
    return {
      fill: figure.fill ? fillShape(scene, figure.fill).d : null,
      strokes: [...scene.strokes, ...dimensions.map((s): Stroke => ({ kind: 'dimension', d: polyline(s) }))],
      labels: placed.labels,
      obstacles: [...scene.obstacles, ...dimensions],
      pad,
    };
  }
  return null;
}

/** Подписи, которые что-то задевают, — для тестов (SC-003). */
export function overlaps({ labels, obstacles }: Layout): string[] {
  return labels.flatMap((label, i) => [
    ...labels.slice(i + 1).filter((other) => boxesTouch(label, other)).map((other) => `${label.text} / ${other.text}`),
    ...(obstacles.some((s) => crossesBox(label, s)) ? [`${label.text} / линия`] : []),
    ...(inField(label) ? [] : [`${label.text} за краем`]),
  ]);
}
