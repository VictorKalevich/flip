import type { EquationLevel, EquationType } from './equations';
import {
  type Expr,
  X,
  Y,
  abs,
  difference,
  log,
  num,
  plainText,
  plus,
  plusTimes,
  pow,
  product,
  ratio,
  root,
  sum,
  times,
  tokens,
} from './mathExpr';
import { type Rng, pick, randomInt } from './rng';

// Шаблоны уравнений по типам и уровням — specs/007-mental-equations/research.md, R2: сложность — число действий и
// промежуточных результатов. Каждый шаблон идёт от корня, поэтому ответы всегда удобные, и знает числа каждого действия —
// из них же строится разбор (specs/015-equations-more/plan.md).

/** Несократимая дробь, d ≥ 1. */
export interface Fraction {
  n: number;
  d: number;
}

/** Пояснение к действию разбора; слова — в src/i18n. */
export type NoteId =
  | 'moveNumber'
  | 'moveLeft'
  | 'collect'
  | 'open'
  | 'openAndCollect'
  | 'divide'
  | 'divideBy'
  | 'multiplyBy'
  | 'swap'
  | 'compute'
  | 'factorX'
  | 'zeroProduct'
  | 'vieta'
  | 'discriminant'
  | 'takeRoot'
  | 'positiveBase'
  | 'inversePower'
  | 'negativePower'
  | 'samePower'
  | 'sameBase'
  | 'equalExponents'
  | 'factorPower'
  | 'logMeaning'
  | 'sumOfLogs'
  | 'square'
  | 'cube'
  | 'extraneous'
  | 'twoCases'
  | 'oppositeParts'
  | 'multiplyByDenominator'
  | 'crossMultiply'
  | 'numeratorZero'
  | 'zeroDenominator'
  | 'addEquations'
  | 'subtractEquations'
  | 'multiplyEquation'
  | 'substituteY'
  | 'substitute';

export type Line = readonly [left: Expr, right: Expr];

export interface Step {
  note: NoteId;
  /** Числа пояснения: сумма и произведение корней, посторонний корень… */
  numbers: readonly number[];
  /** Что получилось: одно уравнение или два, если решение ветвится. */
  equations: readonly Line[];
}

export interface Parts {
  left: Expr;
  right: Expr;
  /** Второе уравнение системы. */
  second?: Line;
  /** Все действительные корни по возрастанию; у системы — x. */
  roots: readonly Fraction[];
  /** y системы. */
  y?: number;
  steps: readonly Step[];
}

type Template = (rng: Rng) => Parts;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

function fraction(n: number, d = 1): Fraction {
  if (n === 0) return { n: 0, d: 1 };
  const g = gcd(Math.abs(n), d);
  return { n: n / g, d: d / g };
}

/** По возрастанию, без повторов. */
function rootsOf(roots: ReadonlyArray<number | Fraction>): Fraction[] {
  const all = roots.map((r) => (typeof r === 'number' ? fraction(r) : r)).sort((a, b) => a.n / a.d - b.n / b.d);
  return all.filter((r, i) => i === 0 || r.n !== all[i - 1]!.n || r.d !== all[i - 1]!.d);
}

const parts = (left: Expr, right: Expr, ...roots: Array<number | Fraction>): Parts => ({
  left,
  right,
  roots: rootsOf(roots),
  steps: [],
});

const square = (e: Expr) => pow(e, num(2));
const signed = (rng: Rng, min: number, max: number) => randomInt(rng, min, max) * (rng() < 0.5 ? -1 : 1);
export const fractionExpr = ({ n, d }: Fraction) => (d === 1 ? num(n) : ratio(num(n), num(d)));

// Разбор: действия строятся рядом с уравнением, из тех же чисел.

type Note = NoteId | readonly [NoteId, ...number[]];

function by(note: Note, ...equations: Line[]): Step {
  const [id, ...numbers] = typeof note === 'string' ? ([note] as const) : note;
  return { note: id, numbers, equations };
}

/** Действие, после которого видны корни. */
const toRoots = (note: Note, ...roots: Array<number | Fraction>): Step =>
  by(note, ...rootsOf(roots).map((r): Line => [X, fractionExpr(r)]));

/** kx = v → x = v/k; минус при x не пишется. */
function linear(note: Note, k: number, v: number): Step[] {
  const sign = k < 0 ? -1 : 1;
  return [by(note, [times(sign * k, X), num(sign * v)]), toRoots('divide', fraction(sign * v, sign * k))];
}

const shown = (step: Step) => step.equations.map(([l, r]) => `${plainText(tokens(l))}=${plainText(tokens(r))}`).join();

/** Действия, которые ничего не меняют («делим на 1»), выпадают. */
const explained = (equation: Parts, ...steps: Step[]): Parts => ({
  ...equation,
  steps: steps.filter((step, i) => i === 0 || shown(step) !== shown(steps[i - 1]!)),
});

// Степени, которые помнят наизусть (research.md, R2).

interface PowerFact {
  base: number;
  exp: number;
  value: number;
}

const powerFact = (base: number, exp: number): PowerFact => ({ base, exp, value: base ** exp });

const MAX_EXP: Record<number, number> = { 2: 10, 3: 5, 4: 4, 5: 4, 6: 3, 7: 3, 8: 3, 9: 3, 10: 4 };

const range = (min: number, max: number) => Array.from({ length: max - min + 1 }, (_, i) => min + i);

const POWERS = range(2, 10).flatMap((base) => range(2, MAX_EXP[base]!).map((exp) => powerFact(base, exp)));
const BASIC_POWERS = POWERS.filter(({ base, value }) => value <= (base === 10 ? 1000 : 128));
const BASIC_POWERS_AND_ONE = [...BASIC_POWERS, ...range(2, 9).map((base) => powerFact(base, 0))];

/** Степени с удобным корнем: квадраты до 12², кубы, четвёртые и пятая. */
const ROOT_FACTS = [
  ...range(2, 12).map((base) => powerFact(base, 2)),
  ...[2, 3, 4, 5, 10].map((base) => powerFact(base, 3)),
  ...[2, 3, 10].map((base) => powerFact(base, 4)),
  powerFact(2, 5),
];
const SMALL_ROOT_FACTS = ROOT_FACTS.filter((f) => f.value <= 144);
const SQUARES_AND_CUBES = SMALL_ROOT_FACTS.filter((f) => f.exp <= 3);

/** Для нечётной степени — с отрицательным основанием в половине случаев. */
function withSign({ base, exp, value }: PowerFact, rng: Rng): PowerFact {
  return exp % 2 === 1 && rng() < 0.5 ? { base: -base, exp, value: -value } : { base, exp, value };
}

/** Все t, для которых t^exp = base^exp. */
const powerRoots = ({ base, exp }: PowerFact) => (exp % 2 === 0 ? [-base, base] : [base]);

/** base^exp записью; первая степень не пишется. */
const power = (base: number, exp: number) => (exp === 1 ? num(base) : pow(num(base), num(exp)));

/** g^p и g^q — степени одного числа, показатель q/p не целый: 4 и 8, 27 и 9. */
const SAME_BASE = [2, 3, 5, 10].flatMap((g) =>
  range(2, Math.min(5, MAX_EXP[g]!))
    .filter((p) => g ** p <= (g === 10 ? 1000 : 128))
    .flatMap((p) =>
      range(1, Math.min(8, MAX_EXP[g]!))
        .filter((q) => q % p !== 0)
        .map((q) => ({ g, p, q, from: g ** p, to: g ** q, exp: fraction(q, p) })),
    ),
);

/** log_b x + log_b(x + a) = n: x — меньший или больший множитель числа b^n; большие b^n в уме не разложить. */
const LOG_SUMS = [
  ...[6, 10, 12].map((base) => powerFact(base, 1)),
  ...BASIC_POWERS.filter((f) => f.value <= 128),
].flatMap(({ base, exp, value }) =>
  range(1, value)
    .filter((x) => value % x === 0)
    .map((x) => ({ base, exp, value, x, a: value / x - x }))
    .filter(({ a }) => a !== 0 && Math.abs(a) <= 20),
);

/** log_b(log_c x) = n → x = c^(b^n). */
const NESTED_LOGS = [2, 3, 4, 5].flatMap((b) =>
  [2, 3, 5, 10].flatMap((c) =>
    [1, 2, 3].filter((n) => b ** n <= MAX_EXP[c]!).map((n) => ({ b, c, n, x: c ** (b ** n) })),
  ),
);

/** x^(p/q) = r^p → x = r^q. */
const FRACTIONAL_POWERS = [
  ...[2, 3, 4, 5, 10].map((r) => ({ p: 3, q: 2, r })),
  ...[2, 3].flatMap((r) => [
    { p: 3, q: 4, r },
    { p: 5, q: 2, r },
  ]),
];

/** Пары чисел с общей чётностью: большее и меньшее. */
const EVEN_PAIRS = range(-8, 8).flatMap((small) =>
  range(small + 1, 8)
    .filter((big) => (big - small) % 2 === 0)
    .map((big) => ({ big, small })),
);

/** |2x + b| = x + c: корни big и small. */
const MODULUS_TWO_ROOTS = EVEN_PAIRS.map(({ big, small }) => ({
  big,
  small,
  b: (-3 * small - big) / 2,
  c: (big - 3 * small) / 2,
})).filter(({ b, c }) => b !== 0 && c !== 0 && Math.abs(b) <= 12 && Math.abs(c) <= 12);

/** |x + b| = 2x + c: корень big, посторонний — small. */
const MODULUS_ONE_ROOT = EVEN_PAIRS.map(({ big, small }) => ({
  big,
  small,
  b: (big - 3 * small) / 2,
  c: (-big - 3 * small) / 2,
})).filter(({ b, c }) => b !== 0 && c !== 0 && Math.abs(b) <= 12 && Math.abs(c) <= 12);

/** Два разных множителя для k(x + a) = m(x + b): x + a = m·t, x + b = k·t. */
function balanced(k: number, m: number, rng: Rng): { x: number; a: number; b: number } {
  const t = signed(rng, 1, 2);
  const x = signed(rng, 1, 8);
  return { x, a: m * t - x, b: k * t - x };
}

/** x² + px + q с корнями r1 и r2. */
const monic = (r1: number, r2: number) => plus(plusTimes(square(X), -(r1 + r2), X), r1 * r2);

const vieta = (r1: number, r2: number): Note => ['vieta', r1 + r2, r1 * r2];

/** Пара целых корней с ненулевой суммой: иначе нет слагаемого с x. */
function rootPair(max: number, maxProduct: number, rng: Rng): [number, number] {
  const r1 = signed(rng, 1, max);
  const r2 = signed(rng, 1, Math.min(max, Math.floor(maxProduct / Math.abs(r1))));
  return [r1, r2 === -r1 ? r1 : r2];
}

/** Система: второе уравнение, x и y; разбор заканчивается ими. */
function system(first: Line, second: Line, x: number, y: number, ...steps: Step[]): Parts {
  const equation: Parts = { left: first[0], right: first[1], second, roots: rootsOf([x]), y, steps: [] };
  return explained(equation, ...steps, by('substitute', [X, num(x)], [Y, num(y)]));
}

export const TEMPLATES: Record<EquationType, Record<EquationLevel, readonly Template[]>> = {
  linear: {
    easy: [
      // 7x − 4 = 31
      (rng) => {
        const a = randomInt(rng, 2, 9);
        const x = randomInt(rng, 2, 10);
        const b = signed(rng, 1, Math.min(10, a * x - 1));
        return explained(parts(plus(times(a, X), b), num(a * x + b), x), ...linear('moveNumber', a, a * x));
      },
      // x/6 = 8
      (rng) => {
        const a = randomInt(rng, 2, 9);
        const q = randomInt(rng, 2, 10);
        return explained(parts(ratio(X, num(a)), num(q), a * q), toRoots(['multiplyBy', a], a * q));
      },
      // 20 − x = 13
      (rng) => {
        const a = randomInt(rng, 11, 30);
        const x = randomInt(rng, 2, a - 1);
        return explained(
          parts(difference(num(a), X), num(a - x), x),
          by('swap', [X, difference(num(a), num(a - x))]),
          toRoots('compute', x),
        );
      },
    ],
    medium: [
      // 4(x + 3) = 28
      (rng) => {
        const a = randomInt(rng, 2, 9);
        const inner = signed(rng, 1, 10);
        const b = signed(rng, 1, 9);
        return explained(
          parts(times(a, plus(X, b)), num(a * inner), inner - b),
          by(['divideBy', a], [plus(X, b), num(inner)]),
          toRoots('moveNumber', inner - b),
        );
      },
      // 7x + 5 = 3x + 21
      (rng) => {
        const c = randomInt(rng, 2, 6);
        const k = randomInt(rng, 2, 6);
        const x = signed(rng, 1, 9);
        const b = signed(rng, 1, 15);
        return explained(
          parts(plus(times(c + k, X), b), plus(times(c, X), k * x + b), x),
          ...linear('collect', k, k * x),
        );
      },
    ],
    hard: [
      // 3(x + 4) = 5(x − 2)
      (rng) => {
        const k = randomInt(rng, 2, 7);
        const m = pick(range(2, 7).filter((v) => v !== k), rng);
        const { x, a, b } = balanced(k, m, rng);
        return explained(
          parts(times(k, plus(X, a)), times(m, plus(X, b)), x),
          by('open', [plus(times(k, X), k * a), plus(times(m, X), m * b)]),
          ...linear('collect', k - m, m * b - k * a),
        );
      },
      // 5(x + 2) − 3(x − 1) = 19
      (rng) => {
        const a = randomInt(rng, 3, 7);
        const c = randomInt(rng, 2, a - 1);
        const x = signed(rng, 1, 8);
        const b = signed(rng, 1, 6);
        const d = signed(rng, 1, 6);
        const right = a * (x + b) - c * (x + d);
        const free = a * b - c * d;
        return explained(
          parts(difference(times(a, plus(X, b)), times(c, plus(X, d))), num(right), x),
          by('openAndCollect', [plus(times(a - c, X), free), num(right)]),
          ...linear('moveNumber', a - c, right - free),
        );
      },
      // x/2 + x/3 = 10
      (rng) => {
        const [a, b, common] = pick(
          [
            [2, 3, 6],
            [2, 5, 10],
            [3, 4, 12],
            [3, 6, 6],
            [2, 4, 4],
            [4, 6, 12],
            [2, 6, 6],
          ] as const,
          rng,
        );
        const x = common * signed(rng, 1, 4);
        const right = x / a + x / b;
        return explained(
          parts(sum(ratio(X, num(a)), ratio(X, num(b))), num(right), x),
          ...linear(['multiplyBy', common], common / a + common / b, right * common),
        );
      },
    ],
  },

  quadratic: {
    easy: [
      // x² − 7x = 0
      (rng) => {
        const r = signed(rng, 2, 12);
        return explained(
          parts(plusTimes(square(X), -r, X), num(0), 0, r),
          by('factorX', [product(X, plus(X, -r)), num(0)]),
          toRoots('zeroProduct', 0, r),
        );
      },
      // x² − 49 = 0
      (rng) => {
        const r = randomInt(rng, 2, 12);
        return explained(
          parts(plus(square(X), -r * r), num(0), r, -r),
          by('moveNumber', [square(X), num(r * r)]),
          toRoots('takeRoot', r, -r),
        );
      },
      // (x − 3)(x + 5) = 0
      (rng) => {
        const r1 = signed(rng, 1, 9);
        const r2 = signed(rng, 1, 9);
        const other = r2 === r1 ? -r1 : r2;
        return explained(
          parts(product(plus(X, -r1), plus(X, -other)), num(0), r1, other),
          toRoots('zeroProduct', r1, other),
        );
      },
    ],
    medium: [
      // x² − 5x + 6 = 0
      (rng) => {
        const [r1, r2] = rootPair(9, 48, rng);
        return explained(parts(monic(r1, r2), num(0), r1, r2), toRoots(vieta(r1, r2), r1, r2));
      },
      // x² + 2x = 15
      (rng) => {
        const [r1, r2] = rootPair(9, 48, rng);
        return explained(
          parts(plusTimes(square(X), -(r1 + r2), X), num(-r1 * r2), r1, r2),
          by('moveLeft', [monic(r1, r2), num(0)]),
          toRoots(vieta(r1, r2), r1, r2),
        );
      },
    ],
    hard: [
      // x² − 4x − 96 = 0
      (rng) => {
        const r1 = signed(rng, 3, 9);
        const r2 = signed(rng, 10, 15);
        return explained(parts(monic(r1, r2), num(0), r1, r2), toRoots(vieta(r1, r2), r1, r2));
      },
      // 3x² − 15x + 18 = 0
      (rng) => {
        const k = randomInt(rng, 2, 5);
        const [r1, r2] = rootPair(6, 24, rng);
        return explained(
          parts(plus(plusTimes(times(k, square(X)), -k * (r1 + r2), X), k * r1 * r2), num(0), r1, r2),
          by(['divideBy', k], [monic(r1, r2), num(0)]),
          toRoots(vieta(r1, r2), r1, r2),
        );
      },
      // 2x² − 5x + 2 = 0: корни r и m/a
      (rng) => {
        const a = pick([2, 3], rng);
        const r = signed(rng, 1, 5);
        const m = pick(a === 2 ? [1, 3, 5] : [1, 2, 4, 5], rng) * (rng() < 0.5 ? -1 : 1);
        return explained(
          parts(plus(plusTimes(times(a, square(X)), -(m + a * r), X), r * m), num(0), r, fraction(m, a)),
          toRoots(['discriminant', (m - a * r) ** 2], r, fraction(m, a)),
        );
      },
    ],
  },

  power: {
    easy: [
      // x³ = 64
      (rng) => {
        const f = withSign(pick(ROOT_FACTS, rng), rng);
        return explained(
          parts(pow(X, num(f.exp)), num(f.value), ...powerRoots(f)),
          toRoots('takeRoot', ...powerRoots(f)),
        );
      },
    ],
    medium: [
      // 3x² = 75
      (rng) => {
        const f = withSign(pick(SMALL_ROOT_FACTS, rng), rng);
        const k = randomInt(rng, 2, 5);
        return explained(
          parts(times(k, pow(X, num(f.exp))), num(k * f.value), ...powerRoots(f)),
          by(['divideBy', k], [pow(X, num(f.exp)), num(f.value)]),
          toRoots('takeRoot', ...powerRoots(f)),
        );
      },
      // x³ + 5 = 32
      (rng) => {
        const f = withSign(pick(SMALL_ROOT_FACTS, rng), rng);
        const b = signed(rng, 1, 20);
        return explained(
          parts(plus(pow(X, num(f.exp)), b), num(f.value + b), ...powerRoots(f)),
          by('moveNumber', [pow(X, num(f.exp)), num(f.value)]),
          toRoots('takeRoot', ...powerRoots(f)),
        );
      },
      // (x − 2)² = 49
      (rng) => {
        const f = withSign(pick(SQUARES_AND_CUBES, rng), rng);
        const a = signed(rng, 1, 9);
        const roots = powerRoots(f).map((r) => r - a);
        return explained(
          parts(pow(plus(X, a), num(f.exp)), num(f.value), ...roots),
          by('takeRoot', ...powerRoots(f).map((r): Line => [plus(X, a), num(r)])),
          toRoots('moveNumber', ...roots),
        );
      },
    ],
    hard: [
      // 2(x + 1)³ = 54
      (rng) => {
        const f = withSign(pick(SQUARES_AND_CUBES, rng), rng);
        const k = randomInt(rng, 2, 5);
        const a = signed(rng, 1, 9);
        const inner = pow(plus(X, a), num(f.exp));
        const roots = powerRoots(f).map((r) => r - a);
        return explained(
          parts(times(k, inner), num(k * f.value), ...roots),
          by(['divideBy', k], [inner, num(f.value)]),
          by('takeRoot', ...powerRoots(f).map((r): Line => [plus(X, a), num(r)])),
          toRoots('moveNumber', ...roots),
        );
      },
      // (2x + 1)² = 25: нечётные r и b дают два целых корня
      (rng) => {
        const r = pick([3, 5, 7, 9, 11], rng);
        const x = signed(rng, 1, 6);
        const b = r - 2 * x;
        const inner = plus(times(2, X), b);
        return explained(
          parts(square(inner), num(r * r), x, x - r),
          by('takeRoot', [inner, num(-r)], [inner, num(r)]),
          by('moveNumber', [times(2, X), num(-r - b)], [times(2, X), num(r - b)]),
          toRoots('divide', x, x - r),
        );
      },
      // (3x − 1)³ = 125
      (rng) => {
        const a = randomInt(rng, 2, 5);
        const x = signed(rng, 1, 6);
        const r = signed(rng, 2, 5);
        const inner = plus(times(a, X), r - a * x);
        return explained(
          parts(pow(inner, num(3)), num(r ** 3), x),
          by('takeRoot', [inner, num(r)]),
          ...linear('moveNumber', a, a * x),
        );
      },
      // x^(3/2) = 27
      (rng) => {
        const { p, q, r } = pick(FRACTIONAL_POWERS, rng);
        return explained(
          parts(pow(X, ratio(num(p), num(q))), num(r ** p), r ** q),
          by(['inversePower', q, p], [X, pow(num(r ** p), ratio(num(q), num(p)))]),
          toRoots('compute', r ** q),
        );
      },
      // x⁻² = 1/16
      (rng) => {
        const f = pick(SQUARES_AND_CUBES, rng);
        return explained(
          parts(pow(X, num(-f.exp)), ratio(num(1), num(f.value)), ...powerRoots(f)),
          by('negativePower', [pow(X, num(f.exp)), num(f.value)]),
          toRoots('takeRoot', ...powerRoots(f)),
        );
      },
    ],
  },

  exponential: {
    easy: [
      // 2ˣ = 32
      (rng) => {
        const f = pick(BASIC_POWERS_AND_ONE, rng);
        const left = pow(num(f.base), X);
        return explained(
          parts(left, num(f.value), f.exp),
          by('samePower', [left, pow(num(f.base), num(f.exp))]),
          toRoots('equalExponents', f.exp),
        );
      },
    ],
    medium: [
      // 3ˣ⁺² = 81
      (rng) => {
        const f = pick(POWERS, rng);
        const a = signed(rng, 1, 9);
        const left = pow(num(f.base), plus(X, a));
        return explained(
          parts(left, num(f.value), f.exp - a),
          by('samePower', [left, pow(num(f.base), num(f.exp))]),
          by('equalExponents', [plus(X, a), num(f.exp)]),
          toRoots('moveNumber', f.exp - a),
        );
      },
      // 5 · 2ˣ = 40
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        const k = randomInt(rng, 2, 6);
        const left = pow(num(f.base), X);
        return explained(
          parts(times(k, left), num(k * f.value), f.exp),
          by(['divideBy', k], [left, num(f.value)]),
          by('samePower', [left, pow(num(f.base), num(f.exp))]),
          toRoots('equalExponents', f.exp),
        );
      },
      // 2ˣ = 1/8
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        const left = pow(num(f.base), X);
        return explained(
          parts(left, ratio(num(1), num(f.value)), -f.exp),
          by('samePower', [left, pow(num(f.base), num(-f.exp))]),
          toRoots('equalExponents', -f.exp),
        );
      },
    ],
    hard: [
      // 8ˣ = 16
      (rng) => {
        const { g, p, q, from, to, exp } = pick(SAME_BASE, rng);
        return explained(
          parts(pow(num(from), X), num(to), exp),
          by('sameBase', [pow(num(g), times(p, X)), power(g, q)]),
          ...linear('equalExponents', p, q),
        );
      },
      // 2³ˣ⁻¹ = 32
      (rng) => {
        const f = pick(POWERS, rng);
        const a = randomInt(rng, 2, 4);
        const x = signed(rng, 1, 4);
        const inner = plus(times(a, X), f.exp - a * x);
        const left = pow(num(f.base), inner);
        return explained(
          parts(left, num(f.value), x),
          by('samePower', [left, pow(num(f.base), num(f.exp))]),
          by('equalExponents', [inner, num(f.exp)]),
          ...linear('moveNumber', a, a * x),
        );
      },
      // 4ˣ⁺¹ = 8ˣ
      (rng) => {
        const g = pick([2, 3, 5], rng);
        const k = randomInt(rng, 1, 3);
        const m = pick([1, 2, 3].filter((v) => v !== k), rng);
        const { x, a, b } = balanced(k, m, rng);
        const [left, right] = [times(k, plus(X, a)), times(m, plus(X, b))];
        return explained(
          parts(pow(num(g ** k), plus(X, a)), pow(num(g ** m), plus(X, b)), x),
          by('sameBase', [pow(num(g), left), pow(num(g), right)]),
          by('equalExponents', [left, right]),
          ...linear('openAndCollect', k - m, m * b - k * a),
        );
      },
      // 2ˣ⁺¹ + 2ˣ = 24
      (rng) => {
        const [g, maxX] = pick([[2, 5], [3, 3], [5, 2]] as const, rng);
        const k = randomInt(rng, 1, 2);
        const x = randomInt(rng, 1, maxX);
        const minus = rng() < 0.5;
        const big = pow(num(g), plus(X, k));
        const small = pow(num(g), X);
        const factor = g ** k + (minus ? -1 : 1);
        return explained(
          parts(minus ? difference(big, small) : sum(big, small), num(factor * g ** x), x),
          by('factorPower', [times(factor, small), num(factor * g ** x)]),
          by(['divideBy', factor], [small, num(g ** x)]),
          toRoots('equalExponents', x),
        );
      },
    ],
  },

  logarithmic: {
    easy: [
      // log₂ 32 = x
      (rng) => {
        const f = pick(BASIC_POWERS_AND_ONE, rng);
        return explained(
          parts(log(num(f.base), num(f.value)), X, f.exp),
          by('logMeaning', [pow(num(f.base), X), num(f.value)]),
          toRoots('compute', f.exp),
        );
      },
      // log₃ x = 4
      (rng) => {
        const f = pick(BASIC_POWERS_AND_ONE, rng);
        return explained(
          parts(log(num(f.base), X), num(f.exp), f.value),
          by('logMeaning', [X, pow(num(f.base), num(f.exp))]),
          toRoots('compute', f.value),
        );
      },
    ],
    medium: [
      // log₂(x − 3) = 4
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        const a = signed(rng, 1, 20);
        return explained(
          parts(log(num(f.base), plus(X, a)), num(f.exp), f.value - a),
          by('logMeaning', [plus(X, a), pow(num(f.base), num(f.exp))]),
          by('compute', [plus(X, a), num(f.value)]),
          toRoots('moveNumber', f.value - a),
        );
      },
      // logₓ 125 = 3
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        return explained(
          parts(log(X, num(f.value)), num(f.exp), f.base),
          by('logMeaning', [pow(X, num(f.exp)), num(f.value)]),
          toRoots('positiveBase', f.base),
        );
      },
      // 3 log₂ x = 12
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        const k = randomInt(rng, 2, 5);
        const left = log(num(f.base), X);
        return explained(
          parts(times(k, left), num(k * f.exp), f.value),
          by(['divideBy', k], [left, num(f.exp)]),
          by('logMeaning', [X, pow(num(f.base), num(f.exp))]),
          toRoots('compute', f.value),
        );
      },
      // log₂(1/8) = x
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        const right = ratio(num(1), num(f.value));
        return explained(
          parts(log(num(f.base), right), X, -f.exp),
          by('logMeaning', [pow(num(f.base), X), right]),
          by('samePower', [pow(num(f.base), X), pow(num(f.base), num(-f.exp))]),
          toRoots('equalExponents', -f.exp),
        );
      },
    ],
    hard: [
      // log₅(4x + 5) = 2
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        const a = randomInt(rng, 2, 9);
        const x = randomInt(rng, 1, 12);
        const inner = plus(times(a, X), f.value - a * x);
        return explained(
          parts(log(num(f.base), inner), num(f.exp), x),
          by('logMeaning', [inner, num(f.value)]),
          ...linear('moveNumber', a, a * x),
        );
      },
      // log₆ x + log₆(x + 5) = 2: второй корень квадратного уравнения отрицательный и не подходит
      (rng) => {
        const { base, exp, value, x, a } = pick(LOG_SUMS, rng);
        const other = -(x + a);
        const inner = product(X, plus(X, a));
        return explained(
          parts(sum(log(num(base), X), log(num(base), plus(X, a))), num(exp), x),
          by('sumOfLogs', [log(num(base), inner), num(exp)]),
          by('logMeaning', [inner, num(value)]),
          by('moveLeft', [monic(x, other), num(0)]),
          toRoots(vieta(x, other), x, other),
          toRoots(['extraneous', other], x),
        );
      },
      // log₄ 8 = x
      (rng) => {
        const { g, p, q, from, to, exp } = pick(SAME_BASE, rng);
        return explained(
          parts(log(num(from), num(to)), X, exp),
          by('logMeaning', [pow(num(from), X), num(to)]),
          by('sameBase', [pow(num(g), times(p, X)), power(g, q)]),
          ...linear('equalExponents', p, q),
        );
      },
      // log₈ x = 2/3
      (rng) => {
        const { g, q, from, to, exp } = pick(SAME_BASE, rng);
        return explained(
          parts(log(num(from), X), fractionExpr(exp), to),
          by('logMeaning', [X, pow(num(from), fractionExpr(exp))]),
          by('sameBase', [X, power(g, q)]),
          toRoots('compute', to),
        );
      },
      // log₂(log₃ x) = 1
      (rng) => {
        const { b, c, n, x } = pick(NESTED_LOGS, rng);
        const inner = log(num(c), X);
        return explained(
          parts(log(num(b), inner), num(n), x),
          by('logMeaning', [inner, num(b ** n)]),
          by('logMeaning', [X, pow(num(c), num(b ** n))]),
          toRoots('compute', x),
        );
      },
    ],
  },

  radical: {
    easy: [
      // √x = 9
      (rng) => {
        const r = randomInt(rng, 2, 12);
        return explained(parts(root(2, X), num(r), r * r), toRoots('square', r * r));
      },
      // ∛x = 4
      (rng) => {
        const r = pick([2, 3, 4, 5, 10], rng);
        return explained(parts(root(3, X), num(r), r ** 3), toRoots('cube', r ** 3));
      },
      // √(x + 5) = 6
      (rng) => {
        const r = randomInt(rng, 2, 10);
        const a = signed(rng, 1, 20);
        return explained(
          parts(root(2, plus(X, a)), num(r), r * r - a),
          by('square', [plus(X, a), num(r * r)]),
          toRoots('moveNumber', r * r - a),
        );
      },
    ],
    medium: [
      // √(3x + 4) = 5
      (rng) => {
        const a = randomInt(rng, 2, 9);
        const r = randomInt(rng, 2, 12);
        const x = randomInt(rng, 1, 12);
        const inner = plus(times(a, X), r * r - a * x);
        return explained(
          parts(root(2, inner), num(r), x),
          by('square', [inner, num(r * r)]),
          ...linear('moveNumber', a, a * x),
        );
      },
      // 2√x + 3 = 11
      (rng) => {
        const k = randomInt(rng, 2, 5);
        const r = randomInt(rng, 2, 10);
        const b = signed(rng, 1, 20);
        return explained(
          parts(plus(times(k, root(2, X)), b), num(k * r + b), r * r),
          by('moveNumber', [times(k, root(2, X)), num(k * r)]),
          by(['divideBy', k], [root(2, X), num(r)]),
          toRoots('square', r * r),
        );
      },
      // ∛(x − 2) = 3
      (rng) => {
        const r = signed(rng, 2, 5);
        const a = signed(rng, 1, 20);
        return explained(
          parts(root(3, plus(X, a)), num(r), r ** 3 - a),
          by('cube', [plus(X, a), num(r ** 3)]),
          toRoots('moveNumber', r ** 3 - a),
        );
      },
    ],
    hard: [
      // √(x + 6) = x: значения корня r и 1 − r, второе отрицательное — посторонний корень
      (rng) => {
        const r = randomInt(rng, 2, 9);
        const b = signed(rng, 0, 9);
        const x = r - b;
        const other = 1 - r - b;
        return explained(
          parts(root(2, plus(X, r * r - x)), plus(X, b), x),
          by('square', [plus(X, r * r - x), square(plus(X, b))]),
          by('moveLeft', [monic(x, other), num(0)]),
          toRoots(vieta(x, other), x, other),
          toRoots(['extraneous', other], x),
        );
      },
      // √(5x − 6) = x: корни квадратного уравнения r и a − r, отрицательный — посторонний
      (rng) => {
        const a = randomInt(rng, 2, 9);
        const r = randomInt(rng, 2, 9);
        const other = a - r;
        const inner = plus(times(a, X), r * r - a * r);
        const roots = other >= 0 ? [r, other] : [r];
        return explained(
          parts(root(2, inner), X, ...roots),
          by('square', [inner, square(X)]),
          by('moveLeft', [monic(r, other), num(0)]),
          toRoots(vieta(r, other), r, other),
          ...(other >= 0 ? [] : [toRoots(['extraneous', other], r)]),
        );
      },
      // √(x² + 7) = x + 1
      (rng) => {
        const b = signed(rng, 1, 5);
        const x = randomInt(rng, Math.max(1, 1 - b), 12);
        const inner = plus(square(X), 2 * b * x + b * b);
        return explained(
          parts(root(2, inner), plus(X, b), x),
          by('square', [inner, square(plus(X, b))]),
          ...linear('openAndCollect', 2 * b, 2 * b * x),
        );
      },
    ],
  },

  modulus: {
    easy: [
      // |x| = 7
      (rng) => {
        const a = randomInt(rng, 1, 20);
        return explained(parts(abs(X), num(a), a, -a), toRoots('twoCases', a, -a));
      },
      // |x − 3| = 5
      (rng) => {
        const b = signed(rng, 1, 9);
        const c = randomInt(rng, 1, 12);
        return explained(
          parts(abs(plus(X, b)), num(c), c - b, -c - b),
          by('twoCases', [plus(X, b), num(-c)], [plus(X, b), num(c)]),
          toRoots('moveNumber', c - b, -c - b),
        );
      },
    ],
    medium: [
      // |2x − 3| = 7
      (rng) => {
        const a = randomInt(rng, 2, 5);
        const c = a % 2 === 0 ? (a / 2) * randomInt(rng, 1, 5) : a * randomInt(rng, 1, 3);
        const x = signed(rng, 1, 6);
        const b = c - a * x;
        const inner = plus(times(a, X), b);
        const other = x - (2 * c) / a;
        return explained(
          parts(abs(inner), num(c), x, other),
          by('twoCases', [inner, num(-c)], [inner, num(c)]),
          by('moveNumber', [times(a, X), num(a * other)], [times(a, X), num(a * x)]),
          toRoots('divide', x, other),
        );
      },
      // 3|x + 2| = 12
      (rng) => {
        const k = randomInt(rng, 2, 6);
        const b = signed(rng, 1, 9);
        const c = randomInt(rng, 1, 10);
        const inner = plus(X, b);
        return explained(
          parts(times(k, abs(inner)), num(k * c), c - b, -c - b),
          by(['divideBy', k], [abs(inner), num(c)]),
          by('twoCases', [inner, num(-c)], [inner, num(c)]),
          toRoots('moveNumber', c - b, -c - b),
        );
      },
      // |x − 2| + 3 = 8
      (rng) => {
        const b = signed(rng, 1, 9);
        const c = randomInt(rng, 1, 10);
        const d = signed(rng, 1, 9);
        const inner = plus(X, b);
        return explained(
          parts(plus(abs(inner), d), num(c + d), c - b, -c - b),
          by('moveNumber', [abs(inner), num(c)]),
          by('twoCases', [inner, num(-c)], [inner, num(c)]),
          toRoots('moveNumber', c - b, -c - b),
        );
      },
    ],
    hard: [
      // |2x − 1| = x + 4
      (rng) => {
        const { big, small, b, c } = pick(MODULUS_TWO_ROOTS, rng);
        const inner = plus(times(2, X), b);
        return explained(
          parts(abs(inner), plus(X, c), big, small),
          by('twoCases', [inner, difference(num(-c), X)], [inner, plus(X, c)]),
          by('collect', [times(3, X), num(3 * small)], [X, num(big)]),
          toRoots('divide', big, small),
        );
      },
      // |x + 4| = 2x + 5: при втором корне справа отрицательное число
      (rng) => {
        const { big, small, b, c } = pick(MODULUS_ONE_ROOT, rng);
        const inner = plus(X, b);
        return explained(
          parts(abs(inner), plus(times(2, X), c), big),
          by('twoCases', [inner, difference(num(-c), times(2, X))], [inner, plus(times(2, X), c)]),
          by('collect', [times(3, X), num(3 * small)], [X, num(big)]),
          toRoots('divide', big, small),
          toRoots(['extraneous', small], big),
        );
      },
      // |x − 1| = |x + 5|
      (rng) => {
        const a = signed(rng, 1, 9);
        const b = pick(range(-9, 9).filter((v) => v !== 0 && v !== a && (v - a) % 2 === 0), rng);
        return explained(
          parts(abs(plus(X, a)), abs(plus(X, b)), -(a + b) / 2),
          by('oppositeParts', [plus(X, a), difference(num(-b), X)]),
          ...linear('collect', 2, -(a + b)),
        );
      },
    ],
  },

  rational: {
    easy: [
      // 12/x = 3
      (rng) => {
        const x = signed(rng, 2, 9);
        const q = randomInt(rng, 2, 9);
        const right = x < 0 ? -q : q;
        return explained(
          parts(ratio(num(q * Math.abs(x)), X), num(right), x),
          by('multiplyByDenominator', [times(right, X), num(q * Math.abs(x))]),
          toRoots('divide', x),
        );
      },
      // 12/(x + 2) = 3
      (rng) => {
        const t = randomInt(rng, 2, 9);
        const q = randomInt(rng, 2, 9);
        const a = signed(rng, 1, 9);
        return explained(
          parts(ratio(num(q * t), plus(X, a)), num(q), t - a),
          by('multiplyByDenominator', [times(q, plus(X, a)), num(q * t)]),
          by(['divideBy', q], [plus(X, a), num(t)]),
          toRoots('moveNumber', t - a),
        );
      },
    ],
    medium: [
      // (x + 5)/(x − 1) = 3
      (rng) => {
        const k = randomInt(rng, 2, 5);
        const t = signed(rng, 1, 4);
        const x = signed(rng, 1, 8);
        const [a, b] = [k * t - x, t - x];
        return explained(
          parts(ratio(plus(X, a), plus(X, b)), num(k), x),
          by('multiplyByDenominator', [plus(X, a), times(k, plus(X, b))]),
          ...linear('openAndCollect', k - 1, a - k * b),
        );
      },
      // 12/x + 5 = 8
      (rng) => {
        const x = signed(rng, 2, 9);
        const q = randomInt(rng, 2, 9);
        const right = x < 0 ? -q : q;
        const b = signed(rng, 1, 12);
        const left = ratio(num(q * Math.abs(x)), X);
        return explained(
          parts(plus(left, b), num(right + b), x),
          by('moveNumber', [left, num(right)]),
          by('multiplyByDenominator', [times(right, X), num(q * Math.abs(x))]),
          toRoots('divide', x),
        );
      },
    ],
    hard: [
      // 6/(x − 1) = x
      (rng) => {
        const r1 = randomInt(rng, 1, 9);
        const r2 = -pick(range(1, 9).filter((v) => v !== r1), rng);
        const bottom = plus(X, -(r1 + r2));
        const top = num(-r1 * r2);
        return explained(
          parts(ratio(top, bottom), X, r1, r2),
          by('multiplyByDenominator', [product(X, bottom), top]),
          by('moveLeft', [monic(r1, r2), num(0)]),
          toRoots(vieta(r1, r2), r1, r2),
        );
      },
      // 3/(x − 2) = 5/(x + 2)
      (rng) => {
        const k = randomInt(rng, 2, 9);
        const m = pick(range(2, 9).filter((v) => v !== k), rng);
        const { x, a, b } = balanced(k, m, rng);
        return explained(
          parts(ratio(num(k), plus(X, b)), ratio(num(m), plus(X, a)), x),
          by('crossMultiply', [times(k, plus(X, a)), times(m, plus(X, b))]),
          ...linear('openAndCollect', k - m, m * b - k * a),
        );
      },
      // (x² − 5x + 6)/(x − 3) = 0: второй корень числителя обращает в нуль знаменатель
      (rng) => {
        const r1 = signed(rng, 1, 9);
        const r2 = pick(range(-9, 9).filter((v) => v !== 0 && Math.abs(v) !== Math.abs(r1)), rng);
        return explained(
          parts(ratio(monic(r1, r2), plus(X, -r2)), num(0), r1),
          by('numeratorZero', [monic(r1, r2), num(0)]),
          toRoots(vieta(r1, r2), r1, r2),
          toRoots(['zeroDenominator', r2], r1),
        );
      },
    ],
  },

  system: {
    easy: [
      // x + y = 7, x − y = 1
      (rng) => {
        const [x, y] = [signed(rng, 1, 9), signed(rng, 1, 9)];
        return system([sum(X, Y), num(x + y)], [difference(X, Y), num(x - y)], x, y, ...linear('addEquations', 2, 2 * x));
      },
    ],
    medium: [
      // y = 2x + 1, x + y = 10
      (rng) => {
        const k = randomInt(rng, 2, 4);
        const b = signed(rng, 1, 9);
        const x = signed(rng, 1, 5);
        const y = k * x + b;
        return system(
          [Y, plus(times(k, X), b)],
          [sum(X, Y), num(x + y)],
          x,
          y,
          by('substituteY', [plus(times(k + 1, X), b), num(x + y)]),
          ...linear('moveNumber', k + 1, (k + 1) * x),
        );
      },
      // 5x + y = 13, 2x + y = 7
      (rng) => {
        const a = randomInt(rng, 3, 7);
        const b = randomInt(rng, 1, a - 1);
        const [x, y] = [signed(rng, 1, 6), signed(rng, 1, 9)];
        return system(
          [sum(times(a, X), Y), num(a * x + y)],
          [sum(times(b, X), Y), num(b * x + y)],
          x,
          y,
          ...linear('subtractEquations', a - b, (a - b) * x),
        );
      },
    ],
    hard: [
      // 2x + 3y = 12, 5x − 3y = 9
      (rng) => {
        const [a, b] = [randomInt(rng, 2, 5), randomInt(rng, 2, 5)];
        const c = randomInt(rng, 2, 4);
        const [x, y] = [signed(rng, 1, 6), signed(rng, 1, 6)];
        return system(
          [plusTimes(times(a, X), c, Y), num(a * x + c * y)],
          [plusTimes(times(b, X), -c, Y), num(b * x - c * y)],
          x,
          y,
          ...linear('addEquations', a + b, (a + b) * x),
        );
      },
      // 2x + 3y = 13, 3x + y = 9
      (rng) => {
        const b = randomInt(rng, 2, 5);
        const c = randomInt(rng, 2, 4);
        const a = pick(range(2, 7).filter((v) => v !== b * c), rng);
        const [x, y] = [signed(rng, 1, 6), signed(rng, 1, 6)];
        return system(
          [plusTimes(times(a, X), c, Y), num(a * x + c * y)],
          [sum(times(b, X), Y), num(b * x + y)],
          x,
          y,
          by(['multiplyEquation', c], [plusTimes(times(b * c, X), c, Y), num(c * (b * x + y))]),
          ...linear('subtractEquations', b * c - a, (b * c - a) * x),
        );
      },
    ],
  },
};

/** Примеры в списке типов (design.md «Экран режима»). */
export const EXAMPLES: Record<EquationType, Parts> = {
  linear: parts(plus(times(3, X), 5), num(20), 5),
  quadratic: parts(monic(2, 3), num(0), 2, 3),
  power: parts(pow(X, num(3)), num(27), 3),
  exponential: parts(pow(num(2), X), num(32), 5),
  logarithmic: parts(log(num(2), X), num(5), 32),
  radical: parts(root(2, plus(X, 7)), num(4), 9),
  modulus: parts(abs(plus(X, -3)), num(5), 8, -2),
  rational: parts(ratio(num(12), X), num(3), 4),
  system: system([sum(X, Y), num(7)], [difference(X, Y), num(1)], 4, 3),
};
