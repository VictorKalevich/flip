import { type Rng, pick, randomInt } from '../../rng';
import type { TaskLevel } from '../../taskGame';
import { type Draft, type Fact, type Step, type Templates, type Verdict, by } from '../draft';
import type { Figure } from '../figure';
import { PYTHAGOREAN } from '../plane/numbers';
import { QUADRUPLES } from '../solid/polyhedra';
import type { P } from '../vec';
import { type P3, add3, cross3, dot3, length3, sub3 } from '../vec3';

// «Эпюр» (specs/020-descriptive-geometry/spec.md, FR-003): точки с целыми координатами (x; y; z), их горизонтальные проекции P₁ и
// фронтальные P₂. Ось x на эпюре — влево, как в учебниках; P₂ — над осью на высоте z, P₁ — под осью на глубине y.

type Points = Readonly<Record<string, P3>>;

const P1 = (p: P3): P => [-p[0], -p[1]];
const P2 = (p: P3): P => [-p[0], p[2]];

/** Точки в пространстве и их проекции — для измерений. */
const space = (points: Points): Record<string, P3> =>
  Object.fromEntries(
    Object.entries(points).flatMap(([name, [x, y, z]]) => [
      [name, [x, y, z]],
      [`${name}₁`, [x, y, 0]],
      [`${name}₂`, [x, 0, z]],
    ]),
  );

/** Эпюр: проекции точек, линии связи, ось x; отрезки — их проекциями. */
function epure(points: Points, segments: readonly string[] = []): Figure {
  const xs = Object.values(points).map((p) => p[0]);
  const reach = Math.max(...xs) + 1;
  return {
    points: {
      ...Object.fromEntries(Object.entries(points).flatMap(([name, p]) => [[`${name}₁`, P1(p)], [`${name}₂`, P2(p)]])),
      u: [-reach, 0],
      w: [0.6, 0],
    },
    thin: ['uw', ...Object.keys(points).map((name) => `${name}₁${name}₂`)],
    lines: segments.flatMap((s) => {
      const [a, b] = [s[0], s[1]];
      return [`${a}₁${b}₁`, `${a}₂${b}₂`];
    }),
    notes: [{ text: 'x', at: [-reach - 0.3, 0.35] }],
  };
}

const coordinates = (points: Points): Fact[] => Object.entries(points).map(([name, [x, y, z]]) => ['coordinates', name, String(x), String(y), String(z)]);
const delta = (a: P3, b: P3) => sub3(b, a).map(Math.abs) as unknown as [number, number, number];
const coordinate = (rng: Rng) => randomInt(rng, 1, 7);
/** Сдвиг отрезка: чтобы на эпюре он не стоял всегда у оси. */
const offset = (rng: Rng): P3 => [randomInt(rng, 0, 2), randomInt(rng, 0, 3), randomInt(rng, 0, 3)];
const point = (rng: Rng): P3 => [coordinate(rng), coordinate(rng), coordinate(rng)];

/** Точки различимы на эпюре: проекции не совпадают и не лежат на оси. */
const distinct = (points: Points) => {
  const all = Object.values(points);
  return all.every((p) => p[1] > 0 && p[2] > 0) && all.every((p, i) => all.every((q, j) => i === j || p[0] !== q[0] || p[1] !== q[1] || p[2] !== q[2]));
};

export type LineKind = 'horizontal' | 'frontal' | 'profile' | 'horizontalProjecting' | 'frontalProjecting' | 'general';

/** Вид прямой по тому, какие координаты у её точек совпадают. */
export function lineKind(a: P3, b: P3): LineKind {
  const [dx, dy, dz] = delta(a, b);
  if (dx === 0 && dy === 0) return 'horizontalProjecting';
  if (dx === 0 && dz === 0) return 'frontalProjecting';
  if (dz === 0) return 'horizontal';
  if (dy === 0) return 'frontal';
  if (dx === 0) return 'profile';
  return 'general';
}

export type Position = 'parallelLines' | 'crossingLines' | 'skewLines';

export function position(a: P3, b: P3, c: P3, d: P3): Position {
  const [u, v] = [sub3(b, a), sub3(d, c)];
  if (length3(cross3(u, v)) < 1e-9) return 'parallelLines';
  return Math.abs(dot3(sub3(c, a), cross3(u, v))) < 1e-9 ? 'crossingLines' : 'skewLines';
}

export const onLine = (c: P3, a: P3, b: P3) => length3(cross3(sub3(c, a), sub3(b, a))) < 1e-9;

const verdict = (id: Verdict['verdict'], ...args: string[]): Verdict => ({ verdict: id, args });
const list = (points: Points) => Object.entries(points).map(([n, [x, y, z]]) => `${n}(${x}; ${y}; ${z})`).join(', ');

const easy: Templates = {
  toPlane: (rng) => {
    const A = point(rng);
    const horizontal = rng() < 0.5;
    const [plane, find, value] = horizontal ? ['π₁', 'AA₁', A[2]] : ['π₂', 'AA₂', A[1]];
    return {
      facts: coordinates({ A }),
      given: {},
      find,
      ask: ['distancePointPlane', 'A', plane],
      answer: value,
      figure: epure({ A }),
      space: space({ A }),
      steps: [by(horizontal ? 'heightIsZ' : 'depthIsY', `${find} = ${value}`)],
    };
  },

  toAxis: (rng) => {
    const [y, z, d] = pick(
      PYTHAGOREAN.filter(([a, b]) => a <= 12 && b <= 12),
      rng,
    );
    const A: P3 = [randomInt(rng, 1, 6), y, z];
    const points = space({ A });
    return {
      facts: coordinates({ A }),
      given: {},
      find: 'AK',
      ask: ['distanceAxis', 'A'],
      answer: d,
      figure: epure({ A }),
      space: { ...points, K: [A[0], 0, 0] },
      steps: [by('axisDistance', `AK² = ${y}² + ${z}² = ${d * d}`, `AK = ${d}`)],
    };
  },

  frontal: (rng) => {
    const [dx, dz, d] = pick(
      PYTHAGOREAN.filter(([a, b]) => a <= 7 && b <= 7),
      rng,
    );
    const [y, z] = [randomInt(rng, 1, 5), randomInt(rng, 1, 3)];
    const A: P3 = [dx + 1, y, z];
    const B: P3 = [1, y, z + dz];
    return {
      facts: coordinates({ A, B }),
      given: {},
      find: 'AB',
      ask: ['trueLength', 'AB'],
      answer: d,
      figure: epure({ A, B }, ['AB']),
      space: space({ A, B }),
      steps: [by('frontalTrue', `AB = A₂B₂ = √{${dx}² + ${dz}²} = ${d}`)],
    };
  },
};

function trueLength(rng: Rng, small: boolean): Draft | null {
  const [p, q, r, d] = pick(
    QUADRUPLES.filter((s) => s[3] <= (small ? 9 : 17) && s[0] <= 7 && s[1] <= 7),
    rng,
  );
  const [dx, dy, dz] = rng() < 0.5 ? [p, q, r] : [q, p, r];
  if (dz > 9) return null;
  const o = offset(rng);
  const back = rng() < 0.5;
  const A = add3(o, [1 + dx, back ? 1 + dy : 1, 1]);
  const B = add3(o, [1, back ? 1 : 1 + dy, 1 + dz]);
  const horizontal = dx * dx + dy * dy;
  // Способ прямоугольного треугольника: катет A₁B₁ и перпендикуляр к нему длиной Δz.
  const [a, b] = [P1(A), P1(B)];
  const along = [b[0] - a[0], b[1] - a[1]];
  const size = Math.hypot(along[0]!, along[1]!);
  const tip: P = [b[0] - (along[1]! / size) * dz, b[1] + (along[0]! / size) * dz];
  return {
    facts: coordinates({ A, B }),
    given: {},
    find: 'AB',
    ask: ['trueLength', 'AB'],
    answer: d,
    figure: { ...epure({ A, B }, ['AB']), extra: { points: { t: tip }, lines: ['B₁tA₁'] } },
    space: space({ A, B }),
    steps: [
      by('horizontalProjection', `A₁B₁² = ${dx}² + ${dy}² = ${horizontal}`),
      by('rightTriangleMethod', `AB² = A₁B₁² + ${dz}² = ${d * d}`, `AB = ${d}`),
    ],
  };
}

const medium: Templates = {
  trueLength: (rng) => trueLength(rng, true),

  lineKind: (rng) => {
    const kind = pick(['horizontal', 'frontal', 'profile', 'horizontalProjecting', 'frontalProjecting', 'general'] as const, rng);
    const A = point(rng);
    const B: P3 = [
      kind === 'profile' || kind === 'horizontalProjecting' || kind === 'frontalProjecting' ? A[0] : coordinate(rng),
      kind === 'frontal' || kind === 'horizontalProjecting' ? A[1] : kind === 'frontalProjecting' ? A[1] : coordinate(rng),
      kind === 'horizontal' || kind === 'frontalProjecting' ? A[2] : coordinate(rng),
    ];
    const points = { A, B };
    if (!distinct(points) || lineKind(A, B) !== kind) return null;
    return {
      facts: coordinates(points),
      given: {},
      find: '',
      ask: ['lineKind', 'AB'],
      answer: verdict(kind),
      figure: epure(points, ['AB']),
      space: space(points),
      steps: [by(['sameCoordinates', kind], list(points))],
    };
  },

  angle45: (rng) => {
    const [p, q, h] = pick(
      PYTHAGOREAN.filter(([a, b, c]) => a <= 6 && b <= 6 && c <= 7),
      rng,
    );
    // Угол 45°: с π₁ — разность высот равна длине горизонтальной проекции, с π₂ — разность глубин равна фронтальной.
    const toH = rng() < 0.5;
    const o = offset(rng);
    const A = add3(o, [1 + p, 1, 1]);
    const B = add3(o, toH ? [1, 1 + q, 1 + h] : [1, 1 + h, 1 + q]);
    const points = { A, B };
    const [plane, along] = toH ? ['π₁', 'A₁B₁'] : ['π₂', 'A₂B₂'];
    return {
      facts: coordinates(points),
      given: {},
      find: '∠BAK',
      ask: ['angleLinePlane', 'AB', plane],
      answer: 45,
      figure: epure(points, ['AB']),
      space: { ...space(points), K: toH ? [B[0], B[1], A[2]] : [B[0], A[1], B[2]] },
      steps: [
        by(toH ? 'horizontalProjection' : 'frontalProjection', `${along} = √{${p}² + ${q}²} = ${h}`),
        by('projectionAngle', `BK = ${h}`, `tan ∠BAK = BK/${along} = 1`, '∠BAK = 45°'),
      ],
    };
  },
};

const hard: Templates = {
  position: (rng) => {
    const want = pick(['parallelLines', 'crossingLines', 'skewLines'] as const, rng);
    const [A, B] = [point(rng), point(rng)];
    const C = point(rng);
    const dir = sub3(B, A);
    const D: P3 =
      want === 'parallelLines'
        ? [C[0] + dir[0], C[1] + dir[1], C[2] + dir[2]]
        : want === 'crossingLines'
          ? (() => {
              // D — продолжение CK, где K — середина AB: прямые пересекаются в K.
              const K = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
              return [2 * K[0]! - C[0], 2 * K[1]! - C[1], 2 * K[2]! - C[2]] as P3;
            })()
          : point(rng);
    const points = { A, B, C, D };
    if (!distinct(points) || D.some((v) => !Number.isInteger(v) || v < 1 || v > 8) || position(A, B, C, D) !== want) return null;
    if (lineKind(A, B) !== 'general' || lineKind(C, D) !== 'general') return null;
    const steps: Step[] = [want === 'parallelLines' ? by(['positionRule', want], 'AB ∥ CD') : by(['positionRule', want])];
    return {
      facts: coordinates(points),
      given: {},
      find: '',
      ask: ['position', 'AB', 'CD'],
      answer: verdict(want),
      figure: epure(points, ['AB', 'CD']),
      space: space(points),
      key: want,
      steps,
    };
  },

  pointOnLine: (rng) => {
    const [A, B] = [point(rng), point(rng)];
    const t = pick([1 / 3, 1 / 2, 2 / 3], rng);
    const on = rng() < 0.5;
    const C: P3 = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t + (on ? 0 : 1)];
    const points = { A, B, C };
    if (!C.every(Number.isInteger) || !distinct(points) || lineKind(A, B) !== 'general' || onLine(C, A, B) !== on) return null;
    return {
      facts: coordinates(points),
      given: {},
      find: '',
      ask: ['pointOnLine', 'C', 'AB'],
      answer: verdict(on ? 'onLine' : 'offLine'),
      figure: epure(points, ['AB']),
      space: space(points),
      steps: [
        by(on ? 'projectionsOnLine' : 'projectionOffLine', `A₁C₁ : C₁B₁ = ${t === 1 / 2 ? '1 : 1' : t < 0.5 ? '1 : 2' : '2 : 1'}`),
      ],
    };
  },

  trueLength: (rng) => trueLength(rng, false),
};

export const EPURE: Readonly<Record<TaskLevel, Templates>> = { easy, medium, hard };
