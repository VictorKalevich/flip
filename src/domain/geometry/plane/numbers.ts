import { type Rng, pick, shuffle } from '../../rng';
import { type P, angleAt } from '../vec';

// Удобные числа планиметрии (specs/018-school-geometry/research.md, R1): стороны целые, чертёж не слишком вытянут.

export type Sides = readonly [number, number, number];

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
export const isWhole = (n: number) => Math.abs(n - Math.round(n)) < 1e-9;

/** A(0, 0), C(ac, 0), B — над AC. */
export function bySides(ab: number, bc: number, ac: number): { A: P; B: P; C: P } {
  const x = (ab * ab + ac * ac - bc * bc) / (2 * ac);
  return { A: [0, 0], B: [x, Math.sqrt(ab * ab - x * x)], C: [ac, 0] };
}

/** Прямой угол — C. */
export const rightAtC = (ac: number, bc: number): { A: P; B: P; C: P } => ({ A: [0, 0], C: [ac, 0], B: [ac, bc] });

function smallestAngle([a, b, c]: Sides): number {
  const { A, B, C } = bySides(a, b, c);
  return Math.min(angleAt(B, A, C), angleAt(A, B, C), angleAt(A, C, B));
}

const pairs = (max: number) => range(3, max).flatMap((a) => range(3, max).map((b) => [a, b] as const));
const MIN_ANGLE = 20;

/** [катет, катет, гипотенуза]. */
export const PYTHAGOREAN: readonly Sides[] = pairs(40)
  .map(([a, b]): Sides => [a, b, Math.hypot(a, b)])
  .filter((s) => isWhole(s[2]) && s[2] <= 50 && smallestAngle(s) >= MIN_ANGLE);

/** [сторона, сторона, сторона против угла между ними]; все разные. */
const withAngle = (sign: 1 | -1): readonly Sides[] =>
  pairs(24)
    .map(([a, b]): Sides => [a, b, Math.sqrt(a * a + b * b + sign * a * b)])
    .filter((s) => isWhole(s[2]) && s[0] !== s[1] && smallestAngle(s) >= MIN_ANGLE)
    .map(([a, b, c]) => [a, b, Math.round(c)]);
export const ANGLE_60 = withAngle(-1);
export const ANGLE_120 = withAngle(1);

const area = ([a, b, c]: Sides) => {
  const p = (a + b + c) / 2;
  return Math.sqrt(p * (p - a) * (p - b) * (p - c));
};

/** Разносторонние, не прямоугольные, с целой площадью. */
export const HERON: readonly Sides[] = range(5, 30).flatMap((a) =>
  range(a + 1, 30).flatMap((b) =>
    range(b + 1, Math.min(30, a + b - 1))
      .map((c): Sides => [a, b, c])
      .filter((s) => isWhole(area(s)) && Math.abs(a * a + b * b - s[2] * s[2]) > 0.5 && smallestAngle(s) >= 25),
  ),
);

/** Разносторонние с небольшими сторонами. */
export const SCALENE: readonly Sides[] = range(4, 12).flatMap((a) =>
  range(4, 12).flatMap((b) =>
    range(4, 12)
      .map((c): Sides => [a, b, c])
      .filter(([x, y, z]) => new Set([x, y, z]).size === 3 && 2 * Math.max(x, y, z) < x + y + z && smallestAngle([x, y, z]) >= 30),
  ),
);

/** Основание биссектрисы из B на AC, A — в начале координат. */
export const bisectorFoot = (ab: number, bc: number, ac: number): P => [(ac * ab) / (ab + bc), 0];

export const heronArea =(s: Sides) => Math.round(area(s));

export const mixed = (sides: Sides, rng: Rng): Sides => shuffle(sides, rng) as unknown as Sides;

/** Два прямоугольных треугольника с общим катетом: [гипотенуза, общий катет, гипотенуза, часть, часть]. */
export const COMMON_LEG: ReadonlyArray<{ ab: number; bh: number; bc: number; ah: number; hc: number }> = PYTHAGOREAN.flatMap(
  ([ah, bh, ab]) =>
    PYTHAGOREAN.filter(([hc, leg]) => leg === bh && hc !== ah).map(([hc, , bc]) => ({ ab, bh, bc, ah, hc })),
).filter(({ ab, bc, ah, hc }) => Math.max(ab, bc, ah + hc) <= 45);

/** Пары p > q или p < q, у которых p · q — квадрат. */
export const SQUARE_PRODUCT: ReadonlyArray<{ p: number; q: number; root: number }> = range(2, 30)
  .flatMap((p) => range(2, 30).map((q) => ({ p, q, root: Math.sqrt(p * q) })))
  .filter(({ p, q, root }) => p !== q && isWhole(root) && Math.max(p, q) <= 4.5 * Math.min(p, q));

/** Несократимые отношения небольших чисел. */
export const RATIOS: ReadonlyArray<readonly [number, number]> = [
  [1, 2],
  [1, 3],
  [2, 3],
  [3, 4],
  [2, 5],
  [3, 5],
  [4, 5],
];

export const even = (n: number) => n - (n % 2);
export const either = <T>(rng: Rng, a: T, b: T): T => pick([a, b], rng);
