import type { Figure, FigurePart } from './figure';
import { pointNames } from './figure';
import type { P } from './vec';
import {
  type P3,
  add3,
  angle3,
  centroid3,
  cross3,
  dist3,
  dot3,
  length3,
  middle3,
  mul3,
  planeNormal,
  polygonArea3,
  polyhedronVolume,
  sub3,
  unit3,
} from './vec3';

// Объёмная фигура: точки в пространстве, грани, тела вращения — и её чертёж в параллельной проекции
// (specs/019-solid-geometry/plan.md). Видимые линии — сплошные, невидимые — пунктиром.

export type Body =
  | { kind: 'cylinder' | 'cone'; base: string; top: string; r: number }
  | { kind: 'sphere'; center: string; r: number }
  /** Сечение шара горизонтальной плоскостью: окружность на сфере, видна её передняя часть. */
  | { kind: 'section'; center: string; r: number; sphere: string };

export interface SolidPart {
  points?: Readonly<Record<string, P3>>;
  /** Отрезки, которые чертятся: рёбра и построения; видимость — по граням и телам. */
  lines?: readonly string[];
  right?: readonly string[];
  equal?: ReadonlyArray<readonly string[]>;
  equalAngles?: ReadonlyArray<readonly string[]>;
  parallel?: ReadonlyArray<readonly string[]>;
}

export interface Solid extends SolidPart {
  points: Readonly<Record<string, P3>>;
  /** Грани выпуклого многогранника — для видимости и объёма. */
  faces?: readonly string[];
  /** Рёбра многогранника. */
  edges?: readonly string[];
  bodies?: readonly Body[];
  /** Сечение или грань, о площади которой речь. */
  fill?: string;
  angles?: Readonly<Record<string, string>>;
  names?: Readonly<Record<string, string | number>>;
  extra?: SolidPart;
}

export interface View {
  /** Поворот вокруг вертикали, градусы. */
  yaw: number;
  /** Наклон: 0 — сбоку, 90 — сверху. */
  pitch: number;
}

export const PITCH = { min: 5, max: 75 } as const;

/** Исходные виды: первый, в котором подписи помещаются, становится видом задачи. */
export const VIEWS: readonly View[] = [
  { yaw: -65, pitch: 22 },
  { yaw: -115, pitch: 22 },
  { yaw: -55, pitch: 30 },
  { yaw: -125, pitch: 30 },
  { yaw: -75, pitch: 16 },
  { yaw: -40, pitch: 26 },
];

const RAD = Math.PI / 180;

export function viewBasis({ yaw, pitch }: View): { right: P3; up: P3; toViewer: P3 } {
  const [cy, sy, cp, sp] = [Math.cos(yaw * RAD), Math.sin(yaw * RAD), Math.cos(pitch * RAD), Math.sin(pitch * RAD)];
  return { right: [-sy, cy, 0], up: [-sp * cy, -sp * sy, cp], toViewer: [cp * cy, cp * sy, sp] };
}

const EPS = 1e-7;

export const allPoints3 = (solid: Solid): Readonly<Record<string, P3>> => ({ ...solid.points, ...solid.extra?.points });

function points3(solid: Solid, path: string): P3[] {
  const all = allPoints3(solid);
  return pointNames(path).map((name) => {
    const p = all[name];
    if (!p) throw new Error(`Нет точки ${name}: ${path}`);
    return p;
  });
}

interface Face {
  points: P3[];
  normal: P3;
}

/** Грани с внешними нормалями. */
function facesOf(solid: Solid): Face[] {
  const faces = (solid.faces ?? []).map((path) => points3(solid, path));
  if (faces.length === 0) return [];
  const center = centroid3(faces.flat());
  return faces.map((points) => {
    const n = planeNormal(points[0]!, points[1]!, points[2]!);
    return { points, normal: dot3(n, sub3(points[0]!, center)) < 0 ? mul3(n, -1) : n };
  });
}

/** Точка на грани: в её плоскости и внутри выпуклого многоугольника (обход вершин — любой). */
function onFace(p: P3, { points, normal }: Face): boolean {
  if (Math.abs(dot3(sub3(p, points[0]!), normal)) > 1e-6) return false;
  const sides = points.map((a, i) => dot3(cross3(sub3(points[(i + 1) % points.length]!, a), sub3(p, a)), normal));
  return sides.every((s) => s >= -1e-6) || sides.every((s) => s <= 1e-6);
}

const insidePolyhedron = (p: P3, faces: readonly Face[]) =>
  faces.length > 0 && faces.every(({ points, normal }) => dot3(sub3(p, points[0]!), normal) < -1e-6);

type Place = 'front' | 'back' | 'inside' | 'outside';

/** Где точка относительно тела вращения и смотрит ли её поверхность на зрителя. */
function placeInBody(solid: Solid, body: Body, p: P3, toViewer: P3): Place {
  const all = allPoints3(solid);
  if (body.kind === 'section') return 'outside';
  if (body.kind === 'sphere') {
    const d = sub3(p, all[body.center]!);
    const r = length3(d);
    if (r < body.r - 1e-6) return 'inside';
    if (r > body.r + 1e-6) return 'outside';
    return dot3(d, toViewer) > EPS ? 'front' : 'back';
  }
  const [base, top] = [all[body.base]!, all[body.top]!];
  const height = top[2] - base[2];
  const t = (p[2] - base[2]) / height;
  if (t < -1e-6 || t > 1 + 1e-6) return 'outside';
  const radial: P3 = [p[0] - base[0], p[1] - base[1], 0];
  const r = length3(radial);
  const edge = body.kind === 'cylinder' ? body.r : body.r * (1 - t);
  if (r > edge + 1e-6) return 'outside';
  const capUp = Math.abs(t - 1) < 1e-6 && body.kind === 'cylinder';
  const capDown = Math.abs(t) < 1e-6;
  if (Math.abs(r - edge) < 1e-6 && edge > 1e-9) {
    const normal: P3 = body.kind === 'cylinder' ? unit3(radial) : unit3([radial[0] * height, radial[1] * height, body.r * r]);
    return dot3(normal, toViewer) > EPS ? 'front' : 'back';
  }
  if (capUp) return toViewer[2] > EPS ? 'front' : 'back';
  if (capDown) return toViewer[2] < -EPS ? 'front' : 'back';
  return 'inside';
}

/** Невидим ли отрезок: он внутри тела, на невидимой грани или поверхности. */
export function isHidden(solid: Solid, path: string, view: View): boolean {
  const { toViewer } = viewBasis(view);
  const [a, b] = points3(solid, path) as [P3, P3];
  const mid = middle3(a, b);
  const faces = facesOf(solid);
  const holding = faces.filter((f) => onFace(a, f) && onFace(b, f));
  if (holding.length > 0) return holding.every((f) => dot3(f.normal, toViewer) <= EPS);
  if (insidePolyhedron(mid, faces)) return true;
  return (solid.bodies ?? []).some((body) => {
    const place = placeInBody(solid, body, mid, toViewer);
    return place === 'inside' || place === 'back';
  });
}

const CURVE_STEPS = 48;

/** Окружность в горизонтальной плоскости: точки по углу. */
const ring = (center: P3, r: number) =>
  Array.from({ length: CURVE_STEPS + 1 }, (_, i): P3 => {
    const a = (i / CURVE_STEPS) * 2 * Math.PI;
    return [center[0] + r * Math.cos(a), center[1] + r * Math.sin(a), center[2]];
  });

/** Ломаная, разрезанная на видимые и невидимые куски. */
function split(points: readonly P3[], visible: (p: P3) => boolean): Array<{ points: P3[]; dashed: boolean }> {
  const out: Array<{ points: P3[]; dashed: boolean }> = [];
  points.forEach((p, i) => {
    if (i === 0) return;
    const prev = points[i - 1]!;
    const dashed = !visible(middle3(prev, p));
    const last = out.at(-1);
    if (last && last.dashed === dashed) last.points.push(p);
    else out.push({ points: [prev, p], dashed });
  });
  return out;
}

/** Контур и основания тел вращения. */
function bodyCurves(solid: Solid, body: Body, view: View): Array<{ points: P3[]; dashed: boolean }> {
  const { toViewer } = viewBasis(view);
  const all = allPoints3(solid);
  if (body.kind === 'section') {
    const c = all[body.sphere]!;
    return split(ring(all[body.center]!, body.r), (p) => dot3(sub3(p, c), toViewer) > 0);
  }
  if (body.kind === 'sphere') {
    const c = all[body.center]!;
    const { right, up } = viewBasis(view);
    const outline = Array.from({ length: CURVE_STEPS + 1 }, (_, i) => {
      const a = (i / CURVE_STEPS) * 2 * Math.PI;
      return add3(c, add3(mul3(right, body.r * Math.cos(a)), mul3(up, body.r * Math.sin(a))));
    });
    return [{ points: outline, dashed: false }, ...split(ring(c, body.r), (p) => dot3(sub3(p, c), toViewer) > 0)];
  }
  const [base, top] = [all[body.base]!, all[body.top]!];
  const height = top[2] - base[2];
  // Касательные: где нормаль боковой поверхности перпендикулярна взгляду.
  const yaw = Math.atan2(toViewer[1], toViewer[0]);
  const flat = Math.hypot(toViewer[0], toViewer[1]);
  const slope = body.kind === 'cylinder' ? 0 : (body.r * toViewer[2]) / (height * flat);
  const tangents = Math.abs(slope) <= 1 ? [yaw + Math.acos(-slope), yaw - Math.acos(-slope)] : [];
  const lateral = (p: P3) => placeInBody(solid, body, p, toViewer) === 'front';
  const curves = [
    ...split(ring(base, body.r), lateral),
    ...(body.kind === 'cylinder' ? [{ points: ring(top, body.r), dashed: toViewer[2] <= EPS }] : []),
  ];
  for (const a of tangents) {
    const foot: P3 = [base[0] + body.r * Math.cos(a), base[1] + body.r * Math.sin(a), base[2]];
    const head: P3 = body.kind === 'cylinder' ? [foot[0], foot[1], top[2]] : top;
    curves.push({ points: [foot, head], dashed: false });
  }
  return curves;
}

const projectWith = (view: View) => {
  const { right, up } = viewBasis(view);
  return (p: P3): P => [dot3(p, right), dot3(p, up)];
};

/** Описанная сфера: по ней — постоянный масштаб при повороте. */
function bounds(solid: Solid): { center: P3; radius: number } {
  const all = Object.values(allPoints3(solid));
  const points = allPoints3(solid);
  const extents = (solid.bodies ?? []).flatMap((body): P3[] => {
    if (body.kind === 'section') return [];
    const centers = body.kind === 'sphere' ? [points[body.center]!] : [points[body.base]!, points[body.top]!];
    const reach: P3 = [body.r, body.r, body.kind === 'sphere' ? body.r : 0];
    return centers.flatMap((c) => [add3(c, reach), sub3(c, reach)]);
  });
  const every = [...all, ...extents];
  const low = [0, 1, 2].map((k) => Math.min(...every.map((p) => p[k]!)));
  const high = [0, 1, 2].map((k) => Math.max(...every.map((p) => p[k]!)));
  const center: P3 = [(low[0]! + high[0]!) / 2, (low[1]! + high[1]!) / 2, (low[2]! + high[2]!) / 2];
  return { center, radius: Math.max(...every.map((p) => dist3(p, center))) };
}

export interface Projected {
  figure: Figure;
  /** Центр и радиус поля в координатах чертежа — один и тот же при любом повороте. */
  frame: { center: P; radius: number };
}

/** Чертёж вида: видимые линии — lines, невидимые — dashed. */
export function project(solid: Solid, view: View): Projected {
  const flat = projectWith(view);
  const projectPoints = (points: Readonly<Record<string, P3>> | undefined) =>
    points && Object.fromEntries(Object.entries(points).map(([name, p]) => [name, flat(p)]));
  const segments = (paths: readonly string[] | undefined) =>
    (paths ?? []).flatMap((path) => {
      const names = pointNames(path);
      return names.slice(1).map((name, i) => `${names[i]}${name}`);
    });
  const part = (source: SolidPart, own: readonly string[]): FigurePart & { dashed: string[] } => {
    const all = [...own, ...segments(source.lines)];
    return {
      points: projectPoints(source.points),
      lines: all.filter((s) => !isHidden(solid, s, view)),
      dashed: all.filter((s) => isHidden(solid, s, view)),
      right: source.right,
      equal: source.equal,
      equalAngles: source.equalAngles,
      parallel: source.parallel,
    };
  };
  const main = part(solid, segments(solid.edges));
  const curves = (solid.bodies ?? []).flatMap((body) => bodyCurves(solid, body, view)).map(({ points, dashed }) => ({
    points: points.map(flat),
    dashed,
  }));
  const { center, radius } = bounds(solid);
  const extra = solid.extra && part(solid.extra, []);
  return {
    figure: {
      ...main,
      points: main.points!,
      curves,
      fill: solid.fill && `S(${solid.fill})`,
      angles: solid.angles,
      names: solid.names,
      ...(extra ? { extra } : {}),
    },
    frame: { center: flat(center), radius },
  };
}

/** Измерения в пространстве: длины, углы, площадь плоского многоугольника, периметр, объём многогранника. */
export function measure3(solid: Solid, name: string): number {
  const named = solid.names?.[name];
  if (typeof named === 'number') return named;
  const full = typeof named === 'string' ? named : name.replace(/^S_\{(.+)\}$/, 'S($1)');
  if (full === 'volume') return polyhedronVolume((solid.faces ?? []).map((f) => points3(solid, f)));
  if (full === 'surface') return (solid.faces ?? []).reduce((s, f) => s + polygonArea3(points3(solid, f)), 0);
  const trig = /^(sin|cos|tan) (.+)$/.exec(full);
  if (trig) {
    const degrees = measure3(solid, trig[2]!.startsWith('∠') ? trig[2]! : `∠${trig[2]}`) * RAD;
    return trig[1] === 'sin' ? Math.sin(degrees) : trig[1] === 'cos' ? Math.cos(degrees) : Math.tan(degrees);
  }
  if (full.startsWith('∠')) {
    const names = pointNames(full.slice(1));
    const corner = names.length === 1 ? solid.angles?.[names[0]!] : full.slice(1);
    if (!corner) throw new Error(`Непонятно, какой угол — ${full}`);
    const [a, v, b] = points3(solid, corner);
    return angle3(a!, v!, b!);
  }
  const shape = /^(S|P)\((.+)\)$/.exec(full);
  if (shape) {
    const points = points3(solid, shape[2]!);
    if (shape[1] === 'S') return polygonArea3(points);
    return points.reduce((s, p, i) => s + dist3(p, points[(i + 1) % points.length]!), 0);
  }
  const ends = pointNames(full);
  if (ends.length === 2 && ends.join('') === full) {
    const [a, b] = points3(solid, full);
    return dist3(a!, b!);
  }
  throw new Error(`Неизвестное измерение: ${name}`);
}
