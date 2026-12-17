import type { Draft } from './draft';
import { type Figure, allPoints, measure, pointNames, pointsOf } from './figure';
import type { FactId } from './phrases';
import { toNumber } from './value';
import { type P, cross, dist, dot, foot, sub } from './vec';

// Проверка задачи измерением чертежа — для тестов (specs/018-school-geometry/research.md, R1, R4): данные, ответ, условие и
// каждое равенство разбора. Возвращает список ошибок.

const EPS = 1e-6;
const near = (a: number, b: number) => Math.abs(a - b) <= EPS * Math.max(1, Math.abs(a), Math.abs(b));

/** Значение записи notation.ts; обозначения — измерения чертежа. */
export function evaluate(figure: Figure, text: string): number {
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
        return measure(figure, `${trig[1]} ${vertex[0]}`);
      }
      const degrees = postfix(primary()) * (Math.PI / 180);
      return trig[1] === 'sin' ? Math.sin(degrees) : trig[1] === 'cos' ? Math.cos(degrees) : Math.tan(degrees);
    }
    const name = /^(∠[A-Z][₁₂]?(?:[A-Z][₁₂]?){0,2}|S_\{[^}]+\}|[A-Z][₁₂]?(?:[A-Z][₁₂]?)*|[a-z](?![a-z]))/.exec(rest);
    if (name) {
      i += name[0].length;
      return measure(figure, name[0]);
    }
    return fail('Непонятно');
  };

  const value = expression();
  if (peek() !== undefined) fail('Лишнее');
  return value;
}

const lineOf = (figure: Figure, path: string) => pointsOf(figure, path) as [P, P];
const parallel = (figure: Figure, one: string, other: string) => {
  const [[a, b], [c, d]] = [lineOf(figure, one), lineOf(figure, other)];
  return near(cross(sub(b, a), sub(d, c)) / (dist(a, b) * dist(c, d)), 0);
};
const perpendicular = (figure: Figure, one: string, other: string) => {
  const [[a, b], [c, d]] = [lineOf(figure, one), lineOf(figure, other)];
  return near(dot(sub(b, a), sub(d, c)) / (dist(a, b) * dist(c, d)), 0);
};
const onLine = (figure: Figure, point: string, path: string) => {
  const [p, [a, b]] = [pointsOf(figure, point)[0]!, lineOf(figure, path)];
  return near(dist(foot(p, a, b), p) / dist(a, b), 0);
};
const onSegment = (figure: Figure, point: string, path: string) => {
  const [p, [a, b]] = [pointsOf(figure, point)[0]!, lineOf(figure, path)];
  return near(dist(a, p) + dist(p, b), dist(a, b));
};
const len = (figure: Figure, name: string) => measure(figure, name);
const angle = (figure: Figure, corner: string) => measure(figure, `∠${corner}`);
const point = (figure: Figure, name: string) => pointsOf(figure, name)[0]!;
const circleOf = (figure: Figure, center: string) => (figure.circles ?? []).find((c) => c.center === center);
const onAnyCircle = (figure: Figure, name: string) =>
  (figure.circles ?? []).some(({ center, r }) => near(dist(point(figure, center), point(figure, name)), r));
const lineDistance = (p: P, [a, b]: [P, P]) => dist(foot(p, a, b), p);

/** Утверждение-фраза верно на чертеже. */
const FACTS: Record<FactId, (f: Figure, ...args: string[]) => boolean> = {
  triangle: (f, abc) => Math.abs(cross(sub(...(pointsOf(f, abc).slice(0, 2) as [P, P])), sub(point(f, abc[2]!), point(f, abc[0]!)))) > EPS,
  rightTriangle: (f, abc, c) => {
    const [a, b] = pointNames(abc!).filter((n) => n !== c);
    return near(angle(f, `${a}${c}${b}`), 90);
  },
  isosceles: (f, _abc, one, other) => near(len(f, one!), len(f, other!)),
  equilateral: (f, abc) => {
    const [a, b, c] = pointNames(abc);
    return near(len(f, a! + b), len(f, b! + c)) && near(len(f, b! + c), len(f, a! + c));
  },
  quadrilateral: () => true,
  parallelogram: (f, abcd) => {
    const [a, b, c, d] = pointNames(abcd);
    return parallel(f, a! + b, d! + c) && parallel(f, b! + c, a! + d);
  },
  rectangle: (f, abcd) => {
    const [a, b, c] = pointNames(abcd);
    return FACTS.parallelogram(f, abcd) && near(angle(f, a! + b + c), 90);
  },
  rhombus: (f, abcd) => {
    const [a, b, c] = pointNames(abcd);
    return FACTS.parallelogram(f, abcd) && near(len(f, a! + b), len(f, b! + c));
  },
  trapezoid: (f, abcd, one, other) => {
    const [a, b, c, d] = pointNames(abcd);
    return parallel(f, one!, other!) && !parallel(f, a! + b, d! + c);
  },
  isoscelesTrapezoid: (f, abcd, one, other) => {
    const [a, b, c, d] = pointNames(abcd);
    return FACTS.trapezoid(f, abcd, one!, other!) && near(len(f, a! + b), len(f, c! + d));
  },
  regularPolygon: () => true,
  adjacent: (f, one, other) => near(angle(f, one!) + angle(f, other!), 180),
  linesCross: (f, one, other, o) => onLine(f, o!, one!) && onLine(f, o!, other!),
  secant: (f, _mn, one, other, m, n) => onLine(f, m!, one!) && onLine(f, n!, other!),
  pointOn: (f, p, segment) => onSegment(f, p!, segment!),
  onExtension: (f, p, segment, end) => {
    const start = pointNames(segment!).find((n) => n !== end)!;
    return onLine(f, p!, segment!) && onSegment(f, end!, start + p);
  },
  altitude: (f, bh, side) => onLine(f, pointNames(bh!)[1]!, side!) && perpendicular(f, bh!, side!),
  bisector: (f, cd, corner) => {
    const [a, c, b] = pointNames(corner!);
    const d = pointNames(cd!)[1];
    return near(angle(f, a! + c + d), angle(f, d! + c + b));
  },
  median: (f, bm, side) => near(len(f, pointNames(side!)[0]! + pointNames(bm!)[1]), len(f, pointNames(bm!)[1]! + pointNames(side!)[1])),
  midline: (f, mn, abc) => {
    const [m, n] = pointNames(mn!);
    const [a, b, c] = pointNames(abc!);
    return FACTS.midpoint(f, m!, a! + b) && FACTS.midpoint(f, n!, b! + c);
  },
  midpoint: (f, m, ab) => {
    const [a, b] = pointNames(ab!);
    return onSegment(f, m!, ab!) && near(len(f, a! + m), len(f, m! + b));
  },
  bisectorsMeet: (f, a, c, k) => {
    const [ka, kc] = [angle(f, `B${a}${k}`), angle(f, `${k}${a}${c}`)];
    return near(ka, kc) && near(angle(f, `B${c}${k}`), angle(f, `${k}${c}${a}`));
  },
  altitudesMeet: (f, one, other, h) => onLine(f, h!, one!) && onLine(f, h!, other!),
  diagonalsMeet: (f, o) => onSegment(f, o!, 'AC') && onSegment(f, o!, 'BD'),
  segmentThrough: (f, ef, o) => onSegment(f, o!, ef!),
  squareIn: (f, square, _abc, side, base) => {
    const [k, l, m, n] = pointNames(square!);
    const sides = [k! + l, l! + m, m! + n, n! + k];
    return (
      sides.every((s) => near(len(f, s), len(f, sides[0]!))) &&
      near(angle(f, k! + l + m), 90) &&
      pointNames(side!).every((p) => onLine(f, p, base!))
    );
  },
  extensionsMeet: (f, one, other, k) => onLine(f, k!, one!) && onLine(f, k!, other!),
  circle: (f, o) => circleOf(f, o!) !== undefined,
  onCircle: (f, ...names) => names.every((n) => onAnyCircle(f, n)),
  tangent: (f, ab, b, o) => onAnyCircle(f, b!) && perpendicular(f, ab!, o! + b),
  diameter: (f, ab, o) => FACTS.midpoint(f, o!, ab!) && pointNames(ab!).every((n) => onAnyCircle(f, n)),
  chord: (f, ab) => pointNames(ab!).every((n) => onAnyCircle(f, n)),
  chordsMeet: (f, one, other, e) =>
    onSegment(f, e!, one!) && onSegment(f, e!, other!) && [...pointNames(one!), ...pointNames(other!)].every((n) => onAnyCircle(f, n)),
  secantFrom: (f, a, c, d) => onLine(f, a!, c! + d) && onAnyCircle(f, c!) && onAnyCircle(f, d!),
  inscribedCircle: (f, abc, o) => {
    const [a, b, c] = pointNames(abc!);
    const r = circleOf(f, o!)?.r ?? NaN;
    return [a! + b, b! + c, a! + c].every((s) => near(lineDistance(point(f, o!), lineOf(f, s)), r));
  },
  circumscribedCircle: (f, abc, o) => {
    const r = circleOf(f, o!)?.r ?? NaN;
    return pointNames(abc!).every((n) => near(dist(point(f, n), point(f, o!)), r));
  },
  inscribedPolygon: (f, abcd) => pointNames(abcd!).every((n) => onAnyCircle(f, n)),
  circumscribedPolygon: (f, abcd) => {
    const names = pointNames(abcd!);
    const [{ center, r }] = f.circles as [{ center: string; r: number }];
    return names.every((n, i) => near(lineDistance(point(f, center), lineOf(f, n + names[(i + 1) % names.length])), r));
  },
  circlesTouch: (f, o, p) => near(dist(point(f, o!), point(f, p!)), circleOf(f, o!)!.r + circleOf(f, p!)!.r),
  commonTangent: (f, ab) => (f.circles ?? []).every(({ center, r }) => near(lineDistance(point(f, center), lineOf(f, ab!)), r)),
  concentric: (f, o) => (f.circles ?? []).filter((c) => c.center === o).length === 2,
};

/** Отношение в строке условия или разбора верно. */
function checkRelation(figure: Figure, line: string): string | null {
  const text = line.replace(/\u00a0/g, ' ');
  for (const [sign, test] of [
    [' ∥ ', parallel],
    [' ⊥ ', perpendicular],
  ] as const) {
    if (text.includes(sign)) {
      const [one, other] = text.split(sign);
      return test(figure, one!, other!) ? null : `неверно: ${line}`;
    }
  }
  if (text.includes(' ∼ ')) {
    const [one, other] = text.split(' ∼ ').map((t) => pointNames(t.replace('△', '')));
    const ratios = [0, 1, 2].map((k) => {
      const [a, b] = [one![k]! + one![(k + 1) % 3], other![k]! + other![(k + 1) % 3]];
      return len(figure, a) / len(figure, b);
    });
    return ratios.every((r) => near(r, ratios[0]!)) ? null : `не подобны: ${line}`;
  }
  const parts = text.split(' = ');
  if (parts.length < 2) return null;
  if (parts.every((p) => p.includes(' : '))) {
    const lists = parts.map((p) => p.split(' : ').map((x) => evaluate(figure, x)));
    const base = lists[0]!;
    return lists.every((l) => l.length === base.length && l.every((x, k) => near(x * base[0]!, base[k]! * l[0]!)))
      ? null
      : `неверно: ${line}`;
  }
  const values = parts.map((p) => evaluate(figure, p));
  return values.every((v) => near(v, values[0]!)) ? null : `неверно: ${line} (${values.join(', ')})`;
}

export function checkProblem(draft: Draft): string[] {
  const { figure, given, find, answer, facts, steps } = draft;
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
    attempt(() => (near(measure(figure, name), toNumber(v)) ? null : `данное ${name}: ${measure(figure, name)} ≠ ${toNumber(v)}`));
  }
  attempt(() => (near(measure(figure, find), toNumber(answer)) ? null : `ответ ${find}: ${measure(figure, find)} ≠ ${toNumber(answer)}`));
  for (const fact of facts) {
    attempt(() => {
      if (typeof fact === 'string') return checkRelation(figure, fact);
      const [id, ...args] = fact;
      return FACTS[id](figure, ...args) ? null : `неверно: ${fact.join(' ')}`;
    });
  }
  for (const corner of [...(figure.right ?? []), ...(figure.extra?.right ?? [])]) {
    attempt(() => (near(angle(figure, corner), 90) ? null : `не прямой: ${corner}`));
  }
  for (const group of [...(figure.equal ?? []), ...(figure.extra?.equal ?? [])]) {
    attempt(() => (group.every((s) => near(len(figure, s), len(figure, group[0]!))) ? null : `не равны: ${group.join(', ')}`));
  }
  for (const group of [...(figure.equalAngles ?? []), ...(figure.extra?.equalAngles ?? [])]) {
    attempt(() => (group.every((c) => near(angle(figure, c), angle(figure, group[0]!))) ? null : `не равны: ${group.join(', ')}`));
  }
  for (const group of figure.parallel ?? []) {
    attempt(() => (group.every((s) => parallel(figure, s, group[0]!)) ? null : `не параллельны: ${group.join(', ')}`));
  }
  for (const { lines } of steps) for (const line of lines) attempt(() => checkRelation(figure, line));
  const last = steps.at(-1)?.lines.at(-1);
  attempt(() => {
    if (!last) return 'нет разбора';
    const result = evaluate(figure, last.split(' = ').at(-1)!);
    return near(result, toNumber(answer)) ? null : `разбор не приходит к ответу: ${last}`;
  });
  const names = Object.keys(allPoints(figure));
  attempt(() => (new Set(names).size === names.length ? null : 'повтор точки'));
  return errors;
}
