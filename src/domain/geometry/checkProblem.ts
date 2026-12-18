import { type Draft, isVerdict } from './draft';
import { allPoints, measure, pointNames } from './figure';
import type { FactId } from './phrases';
import { type Solid, allPoints3, measure3 } from './solid';
import { toNumber } from './value';

// Проверка задачи измерением чертежа или фигуры в пространстве — для тестов (specs/018-school-geometry/research.md, R1,
// R4; specs/019-solid-geometry/plan.md): данные, ответ, условие и каждое равенство разбора. Возвращает список ошибок.

const EPS = 1e-6;
const near = (a: number, b: number) => Math.abs(a - b) <= EPS * Math.max(1, Math.abs(a), Math.abs(b));

export type Measurer = (name: string) => number;

/** Точки, измерения и окружности задачи — на плоскости или в пространстве. */
interface Geo {
  point: (name: string) => readonly number[];
  measure: Measurer;
  circles: ReadonlyArray<{ center: string; r: number }>;
  solid?: Solid;
}

function geoOf(draft: Draft): Geo {
  const { figure, space } = draft;
  // Эпюр (фича 020): измеряются точки в пространстве, а не их проекции на листе.
  const solid = draft.solid ?? (space && { points: space, names: figure.names });
  const points: Readonly<Record<string, readonly number[]>> = solid ? allPoints3(solid) : allPoints(figure);
  return {
    point: (name) => {
      const p = points[name];
      if (!p) throw new Error(`Нет точки ${name}`);
      return p;
    },
    measure: solid ? (name) => measure3(solid, name) : (name) => measure(figure, name),
    circles: [...(figure.circles ?? []), ...(figure.extra?.circles ?? [])],
    solid: draft.solid,
  };
}

export const measurerOf = (draft: Draft): Measurer => geoOf(draft).measure;

/** Значение записи notation.ts; обозначения — измерения. */
export function evaluate(measureName: Measurer, text: string): number {
  const src = text.replace(/\u00a0/g, ' ');
  let i = 0;
  const skip = () => {
    while (src[i] === ' ') i++;
  };
  const peek = () => {
    skip();
    return src[i];
  };
  const fail = (what: string): never => {
    throw new Error(`${what} в «${text}» на ${i}`);
  };

  const expression = (): number => {
    let value = term();
    for (let c = peek(); c === '+' || c === '−'; c = peek()) {
      i++;
      value = c === '+' ? value + term() : value - term();
    }
    return value;
  };

  const term = (): number => {
    let value = unary();
    for (;;) {
      const c = peek();
      if (c === '·' || c === '/' || c === ':') {
        i++;
        const right = unary();
        value = c === '·' ? value * right : value / right;
      } else if (c !== undefined && /[0-9A-Za-z√(π∠]/.test(c) && src[i - 1] !== ' ') {
        // Множитель без знака: «14x», «6√{3}», «2S».
        value *= unary();
      } else return value;
    }
  };

  const unary = (): number => {
    if (peek() === '−') {
      i++;
      return -unary();
    }
    return postfix(primary());
  };

  const postfix = (value: number): number => {
    for (;;) {
      const c = src[i];
      if (c === '²') value **= 2;
      else if (c === '³') value **= 3;
      else if (c !== '°') return value;
      i++;
    }
  };

  const primary = (): number => {
    const c = peek();
    const rest = src.slice(i);
    const number = /^\d+(\.\d+)?/.exec(rest);
    if (number) {
      i += number[0].length;
      return Number(number[0]);
    }
    if (c === 'π') {
      i++;
      return Math.PI;
    }
    if (c === '(') {
      i++;
      const value = expression();
      if (peek() !== ')') fail('Нет «)»');
      i++;
      return value;
    }
    if (rest.startsWith('√{')) {
      i += 2;
      const value = expression();
      if (peek() !== '}') fail('Нет «}»');
      i++;
      return Math.sqrt(value);
    }
    const trig = /^(sin|cos|tan) /.exec(rest);
    if (trig) {
      i += trig[0].length;
      const vertex = /^[A-Z][₁₂]?(?![A-Z])/.exec(src.slice(i));
      if (vertex) {
        i += vertex[0].length;
        return measureName(`${trig[1]} ${vertex[0]}`);
      }
      const degrees = postfix(primary()) * (Math.PI / 180);
      return trig[1] === 'sin' ? Math.sin(degrees) : trig[1] === 'cos' ? Math.cos(degrees) : Math.tan(degrees);
    }
    const name = /^(∠[A-Z][₁₂]?(?:[A-Z][₁₂]?){0,2}|S_\{[^}]+\}|[A-Z][₁₂]?(?:[A-Z][₁₂]?)*|[a-z](?![a-z]))/.exec(rest);
    if (name) {
      i += name[0].length;
      return measureName(name[0]);
    }
    return fail('Непонятно');
  };

  const value = expression();
  if (peek() !== undefined) fail('Лишнее');
  return value;
}

// Векторы любой размерности.
const vsub = (a: readonly number[], b: readonly number[]) => a.map((x, k) => x - b[k]!);
const vdot = (a: readonly number[], b: readonly number[]) => a.reduce((s, x, k) => s + x * b[k]!, 0);
const vlen = (a: readonly number[]) => Math.sqrt(vdot(a, a));
const dist = (a: readonly number[], b: readonly number[]) => vlen(vsub(a, b));
/** Синус угла между векторами — через тождество Лагранжа, без векторного произведения. */
const sine = (u: readonly number[], v: readonly number[]) => {
  const [uu, vv, uv] = [vdot(u, u), vdot(v, v), vdot(u, v)];
  return Math.sqrt(Math.max(0, uu * vv - uv * uv)) / Math.sqrt(uu * vv || 1);
};

const ends = (g: Geo, path: string) => pointNames(path).map(g.point) as [readonly number[], readonly number[]];
const parallel = (g: Geo, one: string, other: string) => {
  const [[a, b], [c, d]] = [ends(g, one), ends(g, other)];
  return near(sine(vsub(b, a), vsub(d, c)), 0);
};
const perpendicular = (g: Geo, one: string, other: string) => {
  const [[a, b], [c, d]] = [ends(g, one), ends(g, other)];
  return near(vdot(vsub(b, a), vsub(d, c)) / (dist(a, b) * dist(c, d)), 0);
};
const lineDistance = (p: readonly number[], [a, b]: readonly (readonly number[])[]) =>
  dist(p, a!) * sine(vsub(p, a!), vsub(b!, a!));
const onLine = (g: Geo, point: string, path: string) => near(lineDistance(g.point(point), ends(g, path)) / dist(...ends(g, path)), 0);
const onSegment = (g: Geo, point: string, path: string) => {
  const [p, [a, b]] = [g.point(point), ends(g, path)];
  return near(dist(a, p) + dist(p, b), dist(a, b));
};
const len = (g: Geo, name: string) => g.measure(name);
const angle = (g: Geo, corner: string) => g.measure(`∠${corner}`);
const circleOf = (g: Geo, center: string) => g.circles.find((c) => c.center === center);
const onAnyCircle = (g: Geo, name: string) => g.circles.some(({ center, r }) => near(dist(g.point(center), g.point(name)), r));
/** Расстояние от точки до плоскости через три точки. */
const planeDistance = (p: readonly number[], [a, b, c]: readonly (readonly number[])[]) => {
  const [u, v, w] = [vsub(b!, a!), vsub(c!, a!), vsub(p, a!)];
  const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
  return Math.abs(vdot(w, n)) / vlen(n);
};
const bodyOf = (g: Geo, kind: string) => g.solid?.bodies?.find((b) => b.kind === kind);

/** Утверждение-фраза верно на чертеже или в пространстве. */
const FACTS: Record<FactId, (g: Geo, ...args: string[]) => boolean> = {
  triangle: (g, abc) => {
    const [a, b, c] = pointNames(abc!).map(g.point);
    return sine(vsub(b!, a!), vsub(c!, a!)) > EPS;
  },
  rightTriangle: (g, abc, c) => {
    const [a, b] = pointNames(abc!).filter((n) => n !== c);
    return near(angle(g, `${a}${c}${b}`), 90);
  },
  isosceles: (g, _abc, one, other) => near(len(g, one!), len(g, other!)),
  equilateral: (g, abc) => {
    const [a, b, c] = pointNames(abc!);
    return near(len(g, a! + b), len(g, b! + c)) && near(len(g, b! + c), len(g, a! + c));
  },
  quadrilateral: () => true,
  parallelogram: (g, abcd) => {
    const [a, b, c, d] = pointNames(abcd!);
    return parallel(g, a! + b, d! + c) && parallel(g, b! + c, a! + d);
  },
  rectangle: (g, abcd) => {
    const [a, b, c] = pointNames(abcd!);
    return FACTS.parallelogram(g, abcd!) && near(angle(g, a! + b + c), 90);
  },
  rhombus: (g, abcd) => {
    const [a, b, c] = pointNames(abcd!);
    return FACTS.parallelogram(g, abcd!) && near(len(g, a! + b), len(g, b! + c));
  },
  trapezoid: (g, abcd, one, other) => {
    const [a, b, c, d] = pointNames(abcd!);
    return parallel(g, one!, other!) && !parallel(g, a! + b, d! + c);
  },
  isoscelesTrapezoid: (g, abcd, one, other) => {
    const [a, b, c, d] = pointNames(abcd!);
    return FACTS.trapezoid(g, abcd!, one!, other!) && near(len(g, a! + b), len(g, c! + d));
  },
  regularPolygon: () => true,
  adjacent: (g, one, other) => near(angle(g, one!) + angle(g, other!), 180),
  linesCross: (g, one, other, o) => onLine(g, o!, one!) && onLine(g, o!, other!),
  secant: (g, _mn, one, other, m, n) => onLine(g, m!, one!) && onLine(g, n!, other!),
  pointOn: (g, p, segment) => onSegment(g, p!, segment!),
  onExtension: (g, p, segment, end) => {
    const start = pointNames(segment!).find((n) => n !== end)!;
    return onLine(g, p!, segment!) && onSegment(g, end!, start + p);
  },
  altitude: (g, bh, side) => onLine(g, pointNames(bh!)[1]!, side!) && perpendicular(g, bh!, side!),
  bisector: (g, cd, corner) => {
    const [a, c, b] = pointNames(corner!);
    const d = pointNames(cd!)[1];
    return near(angle(g, a! + c + d), angle(g, d! + c + b));
  },
  median: (g, bm, side) => FACTS.midpoint(g, pointNames(bm!)[1]!, side!),
  midline: (g, mn, abc) => {
    const [m, n] = pointNames(mn!);
    const [a, b, c] = pointNames(abc!);
    return FACTS.midpoint(g, m!, a! + b) && FACTS.midpoint(g, n!, b! + c);
  },
  midpoint: (g, m, ab) => {
    const [a, b] = pointNames(ab!);
    return onSegment(g, m!, ab!) && near(len(g, a! + m), len(g, m! + b));
  },
  bisectorsMeet: (g, a, c, k) =>
    near(angle(g, `B${a}${k}`), angle(g, `${k}${a}${c}`)) && near(angle(g, `B${c}${k}`), angle(g, `${k}${c}${a}`)),
  altitudesMeet: (g, one, other, h) => onLine(g, h!, one!) && onLine(g, h!, other!),
  diagonalsMeet: (g, o) => onSegment(g, o!, 'AC') && onSegment(g, o!, 'BD'),
  segmentThrough: (g, ef, o) => onSegment(g, o!, ef!),
  squareIn: (g, square, _abc, side, base) => {
    const [k, l, m, n] = pointNames(square!);
    const sides = [k! + l, l! + m, m! + n, n! + k];
    return (
      sides.every((s) => near(len(g, s), len(g, sides[0]!))) &&
      near(angle(g, k! + l + m), 90) &&
      pointNames(side!).every((p) => onLine(g, p, base!))
    );
  },
  extensionsMeet: (g, one, other, k) => onLine(g, k!, one!) && onLine(g, k!, other!),
  circle: (g, o) => circleOf(g, o!) !== undefined,
  onCircle: (g, ...names) => names.every((n) => onAnyCircle(g, n)),
  tangent: (g, ab, b, o) => onAnyCircle(g, b!) && perpendicular(g, ab!, o! + b),
  diameter: (g, ab, o) => FACTS.midpoint(g, o!, ab!) && pointNames(ab!).every((n) => onAnyCircle(g, n)),
  chord: (g, ab) => pointNames(ab!).every((n) => onAnyCircle(g, n)),
  chordsMeet: (g, one, other, e) =>
    onSegment(g, e!, one!) && onSegment(g, e!, other!) && [...pointNames(one!), ...pointNames(other!)].every((n) => onAnyCircle(g, n)),
  secantFrom: (g, a, c, d) => onLine(g, a!, c! + d) && onAnyCircle(g, c!) && onAnyCircle(g, d!),
  inscribedCircle: (g, abc, o) => {
    const [a, b, c] = pointNames(abc!);
    const r = circleOf(g, o!)?.r ?? NaN;
    return [a! + b, b! + c, a! + c].every((s) => near(lineDistance(g.point(o!), ends(g, s)), r));
  },
  circumscribedCircle: (g, abc, o) => {
    const r = circleOf(g, o!)?.r ?? NaN;
    return pointNames(abc!).every((n) => near(dist(g.point(n), g.point(o!)), r));
  },
  inscribedPolygon: (g, abcd) => pointNames(abcd!).every((n) => onAnyCircle(g, n)),
  circumscribedPolygon: (g, abcd) => {
    const names = pointNames(abcd!);
    const [{ center, r }] = g.circles as [{ center: string; r: number }];
    return names.every((n, i) => near(lineDistance(g.point(center), ends(g, n + names[(i + 1) % names.length])), r));
  },
  circlesTouch: (g, o, p) => near(dist(g.point(o!), g.point(p!)), circleOf(g, o!)!.r + circleOf(g, p!)!.r),
  commonTangent: (g, ab) => g.circles.every(({ center, r }) => near(lineDistance(g.point(center), ends(g, ab!)), r)),
  concentric: (g, o) => g.circles.filter((c) => c.center === o).length === 2,
  // Пространство (фича 019): ABCDA₁B₁C₁D₁ — основание ABCD и верхнее A₁B₁C₁D₁.
  cube: (g, name) => {
    const [a, b, c, , a1] = pointNames(name!);
    return FACTS.box(g, name!) && near(len(g, a! + b), len(g, b! + c)) && near(len(g, a! + b), len(g, a! + a1));
  },
  box: (g, name) => {
    const names = pointNames(name!);
    const [a, b, c, d] = names;
    const tops = names.slice(4);
    return (
      FACTS.rectangle(g, `${a}${b}${c}${d}`) &&
      [a, b, c, d].every((p, i) => perpendicular(g, `${p}${tops[i]}`, `${a}${b}`) && perpendicular(g, `${p}${tops[i]}`, `${b}${c}`)) &&
      [a, b, c, d].every((p, i) => near(len(g, `${p}${tops[i]}`), len(g, `${a}${tops[0]}`)))
    );
  },
  rightPrism: (g, name, corner) => {
    const names = pointNames(name!);
    const [a, b, c, a1, b1, c1] = names;
    const base = [a!, b!, c!].filter((n) => n !== corner);
    return (
      near(angle(g, `${base[0]}${corner}${base[1]}`), 90) &&
      [a + a1!, b + b1!, c + c1!].every((s) => perpendicular(g, s, a! + b) && perpendicular(g, s, b! + c))
    );
  },
  regularPrism: (g, name) => {
    const [a, b, c, a1, b1, c1] = pointNames(name!);
    return FACTS.equilateral(g, `${a}${b}${c}`) && [a! + a1, b! + b1, c! + c1].every((s) => perpendicular(g, s, a! + b) && perpendicular(g, s, b! + c));
  },
  regularPyramid: (g, name) => {
    const [s, ...base] = pointNames(name!);
    const square = base.length === 4;
    const sides = base.map((p, i) => `${p}${base[(i + 1) % base.length]}`);
    return (
      sides.every((x) => near(len(g, x), len(g, sides[0]!))) &&
      (!square || near(angle(g, base.slice(0, 3).join('')), 90)) &&
      base.every((p) => near(len(g, s! + p), len(g, s! + base[0])))
    );
  },
  tetrahedron: (g, name) => {
    const [s, a, b, c] = pointNames(name!);
    const edges = [s! + a, s! + b, s! + c, a! + b, b! + c, a! + c];
    return edges.every((e) => near(len(g, e), len(g, edges[0]!)));
  },
  height3: (g, so, base) => {
    const [s, o] = pointNames(so!).map(g.point);
    const plane = pointNames(base!).map(g.point);
    return near(planeDistance(o!, plane), 0) && near(planeDistance(s!, plane), dist(s!, o!));
  },
  apothem: (g, sm, side) => FACTS.midpoint(g, pointNames(sm!)[1]!, side!) && perpendicular(g, sm!, side!),
  cylinder: (g, o, o1) => {
    const body = bodyOf(g, 'cylinder');
    return body?.kind === 'cylinder' && body.base === o && body.top === o1;
  },
  cone: (g, s, o) => {
    const body = bodyOf(g, 'cone');
    return body?.kind === 'cone' && body.top === s && body.base === o;
  },
  sphere: (g, o) => {
    const body = bodyOf(g, 'sphere');
    return body?.kind === 'sphere' && body.center === o;
  },
  onRim: (g, center, ...names) => {
    const body = g.solid?.bodies?.find((b) => ('base' in b ? b.base : b.center) === center);
    return !!body && names.every((n) => near(dist(g.point(n), g.point(center!)), body.r));
  },
  sectionThrough: (_g, ...names) => names.length >= 3,
  pointOnEdge: (g, p, edge) => onSegment(g, p!, edge!),
  squareSection: (g, square) => {
    const [a, b, c, d] = pointNames(square!);
    return FACTS.rhombus(g, square!) && near(angle(g, a! + b + c), 90) && near(len(g, a! + b), len(g, c! + d));
  },
  inscribedSphere: (g, o) => {
    const body = g.solid?.bodies?.find((b) => b.kind === 'sphere' && b.center === o);
    const ends = ['A', 'C₁'].map(g.point);
    return !!body && near(dist(g.point(o!), ends[0]!), dist(g.point(o!), ends[1]!)) && near(body.r * 2, len(g, 'AD'));
  },
  /** Осевое сечение проходит через ось тела: её концы — в плоскости сечения. */
  axialSection: (g, plane) => {
    const body = g.solid?.bodies?.find((b) => b.kind === 'cylinder' || b.kind === 'cone');
    if (!body || !('base' in body)) return false;
    const points = pointNames(plane!).map(g.point);
    return [body.base, body.top].every((n) => near(planeDistance(g.point(n), points.slice(0, 3)), 0));
  },
  sphereSection: (g, center, k) => {
    const body = g.solid?.bodies?.find((b) => b.kind === 'section');
    return body?.kind === 'section' && body.center === center && near(dist(g.point(center!), g.point(k!)), body.r);
  },
  parallelSection: (g, plane) => {
    const points = pointNames(plane!).map(g.point);
    return points.every((p) => near(p[2]!, points[0]![2]!));
  },
  cubesBody: () => true,
  pictureGiven: () => true,
  pictureAndView: () => true,
  viewsGiven: () => true,
  threeViewsGiven: () => true,
  coordinates: (g, name, ...xyz) => g.point(name!).every((v, k) => near(v, Number(xyz[k]))),
  /** Точки — середины рёбер: «M AA₁», «N BB₁»… парами. */
  midpoints: (g, ...pairs) => pairs.every((pair) => {
    const [m, ...edge] = pointNames(pair);
    return FACTS.midpoint(g, m!, edge.join(''));
  }),
};

/** Отношение в строке условия или разбора верно. */
function checkRelation(g: Geo, line: string): string | null {
  const text = line.replace(/\u00a0/g, ' ');
  for (const [sign, test] of [
    [' ∥ ', parallel],
    [' ⊥ ', perpendicular],
  ] as const) {
    if (text.includes(sign)) {
      const [one, other] = text.split(sign);
      return test(g, one!, other!) ? null : `неверно: ${line}`;
    }
  }
  if (text.includes(' ∼ ')) {
    const [one, other] = text.split(' ∼ ').map((t) => pointNames(t.replace('△', '')));
    const ratios = [0, 1, 2].map((k) => {
      const [a, b] = [one![k]! + one![(k + 1) % 3], other![k]! + other![(k + 1) % 3]];
      return len(g, a) / len(g, b);
    });
    return ratios.every((r) => near(r, ratios[0]!)) ? null : `не подобны: ${line}`;
  }
  const parts = text.split(' = ');
  if (parts.length < 2) return null;
  if (parts.every((p) => p.includes(' : '))) {
    const lists = parts.map((p) => p.split(' : ').map((x) => evaluate(g.measure, x)));
    const base = lists[0]!;
    return lists.every((l) => l.length === base.length && l.every((x, k) => near(x * base[0]!, base[k]! * l[0]!)))
      ? null
      : `неверно: ${line}`;
  }
  const values = parts.map((p) => evaluate(g.measure, p));
  return values.every((v) => near(v, values[0]!)) ? null : `неверно: ${line} (${values.join(', ')})`;
}

export function checkProblem(draft: Draft): string[] {
  const { figure, given, find, answer, facts, steps } = draft;
  const g = geoOf(draft);
  const marks = draft.solid ?? figure;
  const errors: string[] = [];
  const attempt = (what: () => string | null) => {
    try {
      const error = what();
      if (error) errors.push(error);
    } catch (e) {
      errors.push((e as Error).message);
    }
  };
  for (const [name, v] of Object.entries(given)) {
    attempt(() => (near(g.measure(name), toNumber(v)) ? null : `данное ${name}: ${g.measure(name)} ≠ ${toNumber(v)}`));
  }
  // Ответ словом или чертежом проверяют тесты своей темы: здесь — только число.
  const value = isVerdict(answer) ? null : toNumber(answer);
  if (value !== null) attempt(() => (near(g.measure(find), value) ? null : `ответ ${find}: ${g.measure(find)} ≠ ${value}`));
  for (const fact of facts) {
    attempt(() => {
      if (typeof fact === 'string') return checkRelation(g, fact);
      const [id, ...args] = fact;
      return FACTS[id](g, ...args) ? null : `неверно: ${fact.join(' ')}`;
    });
  }
  for (const corner of [...(marks.right ?? []), ...(marks.extra?.right ?? [])]) {
    attempt(() => (near(angle(g, corner), 90) ? null : `не прямой: ${corner}`));
  }
  for (const group of [...(marks.equal ?? []), ...(marks.extra?.equal ?? [])]) {
    attempt(() => (group.every((s) => near(len(g, s), len(g, group[0]!))) ? null : `не равны: ${group.join(', ')}`));
  }
  for (const group of [...(marks.equalAngles ?? []), ...(marks.extra?.equalAngles ?? [])]) {
    attempt(() => (group.every((c) => near(angle(g, c), angle(g, group[0]!))) ? null : `не равны: ${group.join(', ')}`));
  }
  for (const group of marks.parallel ?? []) {
    attempt(() => (group.every((s) => parallel(g, s, group[0]!)) ? null : `не параллельны: ${group.join(', ')}`));
  }
  for (const { lines } of steps) for (const line of lines) attempt(() => checkRelation(g, line));
  const last = steps.at(-1)?.lines.at(-1);
  attempt(() => {
    if (steps.length === 0) return 'нет разбора';
    if (value === null) return null;
    if (!last) return 'нет разбора';
    const result = evaluate(g.measure, last.split(' = ').at(-1)!);
    return near(result, value) ? null : `разбор не приходит к ответу: ${last}`;
  });
  return errors;
}
