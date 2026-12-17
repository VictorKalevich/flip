import {
  type Expr,
  type Token,
  X,
  difference,
  log,
  num,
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

// Уравнения для решения в уме. Типы, уровни и шаблоны — specs/007-mental-equations/research.md, R2: сложность —
// число действий и промежуточных результатов. Каждый шаблон идёт от корня, поэтому ответы всегда удобные.

export const EQUATION_TYPES = ['linear', 'quadratic', 'power', 'exponential', 'logarithmic', 'radical'] as const;
export type EquationType = (typeof EQUATION_TYPES)[number];

export const EQUATION_LEVELS = ['easy', 'medium', 'hard'] as const;
export type EquationLevel = (typeof EQUATION_LEVELS)[number];

/** Несократимая дробь, d ≥ 1. */
export interface Fraction {
  n: number;
  d: number;
}

export interface Equation {
  type: EquationType;
  left: Expr;
  right: Expr;
  /** Все действительные корни по возрастанию. */
  roots: readonly Fraction[];
}

type Parts = Omit<Equation, 'type'>;
type Template = (rng: Rng) => Parts;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

function fraction(n: number, d = 1): Fraction {
  if (n === 0) return { n: 0, d: 1 };
  const g = gcd(Math.abs(n), d);
  return { n: n / g, d: d / g };
}

function parts(left: Expr, right: Expr, ...roots: Array<number | Fraction>): Parts {
  const all = roots.map((r) => (typeof r === 'number' ? fraction(r) : r)).sort((a, b) => a.n / a.d - b.n / b.d);
  return { left, right, roots: all.filter((r, i) => i === 0 || r.n !== all[i - 1]!.n || r.d !== all[i - 1]!.d) };
}

const square = (e: Expr) => pow(e, num(2));
const signed = (rng: Rng, min: number, max: number) => randomInt(rng, min, max) * (rng() < 0.5 ? -1 : 1);
const fractionExpr = ({ n, d }: Fraction) => (d === 1 ? num(n) : ratio(num(n), num(d)));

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

/** g^p и g^q — степени одного числа, показатель q/p не целый: 4 и 8, 27 и 9. */
const SAME_BASE = [2, 3, 5, 10].flatMap((g) =>
  range(2, Math.min(5, MAX_EXP[g]!))
    .filter((p) => g ** p <= (g === 10 ? 1000 : 128))
    .flatMap((p) =>
      range(1, Math.min(8, MAX_EXP[g]!))
        .filter((q) => q % p !== 0)
        .map((q) => ({ from: g ** p, to: g ** q, exp: fraction(q, p) })),
    ),
);

/** log_b x + log_b(x + a) = n: x — меньший или больший множитель числа b^n; большие b^n в уме не разложить. */
const LOG_SUMS = [
  ...[6, 10, 12].map((base) => powerFact(base, 1)),
  ...BASIC_POWERS.filter((f) => f.value <= 128),
].flatMap(({ base, exp, value }) =>
  range(1, value)
    .filter((x) => value % x === 0)
    .map((x) => ({ base, exp, x, a: value / x - x }))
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

/** Два разных множителя для k(x + a) = m(x + b): x + a = m·t, x + b = k·t. */
function balanced(k: number, m: number, rng: Rng): { x: number; a: number; b: number } {
  const t = signed(rng, 1, 2);
  const x = signed(rng, 1, 8);
  return { x, a: m * t - x, b: k * t - x };
}

/** x² + px + q с корнями r1 и r2. */
const monic = (r1: number, r2: number) => plus(plusTimes(square(X), -(r1 + r2), X), r1 * r2);

/** Пара целых корней с ненулевой суммой: иначе нет слагаемого с x. */
function rootPair(max: number, maxProduct: number, rng: Rng): [number, number] {
  const r1 = signed(rng, 1, max);
  const r2 = signed(rng, 1, Math.min(max, Math.floor(maxProduct / Math.abs(r1))));
  return [r1, r2 === -r1 ? r1 : r2];
}

const TEMPLATES: Record<EquationType, Record<EquationLevel, readonly Template[]>> = {
  linear: {
    easy: [
      // 7x − 4 = 31
      (rng) => {
        const a = randomInt(rng, 2, 9);
        const x = randomInt(rng, 2, 10);
        const b = signed(rng, 1, Math.min(10, a * x - 1));
        return parts(plus(times(a, X), b), num(a * x + b), x);
      },
      // x/6 = 8
      (rng) => {
        const a = randomInt(rng, 2, 9);
        const q = randomInt(rng, 2, 10);
        return parts(ratio(X, num(a)), num(q), a * q);
      },
      // 20 − x = 13
      (rng) => {
        const a = randomInt(rng, 11, 30);
        const x = randomInt(rng, 2, a - 1);
        return parts(difference(num(a), X), num(a - x), x);
      },
    ],
    medium: [
      // 4(x + 3) = 28
      (rng) => {
        const a = randomInt(rng, 2, 9);
        const inner = signed(rng, 1, 10);
        const b = signed(rng, 1, 9);
        return parts(times(a, plus(X, b)), num(a * inner), inner - b);
      },
      // 7x + 5 = 3x + 21
      (rng) => {
        const c = randomInt(rng, 2, 6);
        const k = randomInt(rng, 2, 6);
        const x = signed(rng, 1, 9);
        const b = signed(rng, 1, 15);
        return parts(plus(times(c + k, X), b), plus(times(c, X), k * x + b), x);
      },
    ],
    hard: [
      // 3(x + 4) = 5(x − 2)
      (rng) => {
        const k = randomInt(rng, 2, 7);
        const m = pick(range(2, 7).filter((v) => v !== k), rng);
        const { x, a, b } = balanced(k, m, rng);
        return parts(times(k, plus(X, a)), times(m, plus(X, b)), x);
      },
      // 5(x + 2) − 3(x − 1) = 19
      (rng) => {
        const a = randomInt(rng, 3, 7);
        const c = randomInt(rng, 2, a - 1);
        const x = signed(rng, 1, 8);
        const b = signed(rng, 1, 6);
        const d = signed(rng, 1, 6);
        return parts(
          difference(times(a, plus(X, b)), times(c, plus(X, d))),
          num(a * (x + b) - c * (x + d)),
          x,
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
        return parts(sum(ratio(X, num(a)), ratio(X, num(b))), num(x / a + x / b), x);
      },
    ],
  },

  quadratic: {
    easy: [
      // x² − 7x = 0
      (rng) => {
        const r = signed(rng, 2, 12);
        return parts(plusTimes(square(X), -r, X), num(0), 0, r);
      },
      // x² − 49 = 0
      (rng) => {
        const r = randomInt(rng, 2, 12);
        return parts(plus(square(X), -r * r), num(0), r, -r);
      },
      // (x − 3)(x + 5) = 0
      (rng) => {
        const r1 = signed(rng, 1, 9);
        const r2 = signed(rng, 1, 9);
        const other = r2 === r1 ? -r1 : r2;
        return parts(product(plus(X, -r1), plus(X, -other)), num(0), r1, other);
      },
    ],
    medium: [
      // x² − 5x + 6 = 0
      (rng) => {
        const [r1, r2] = rootPair(9, 48, rng);
        return parts(monic(r1, r2), num(0), r1, r2);
      },
      // x² + 2x = 15
      (rng) => {
        const [r1, r2] = rootPair(9, 48, rng);
        return parts(plusTimes(square(X), -(r1 + r2), X), num(-r1 * r2), r1, r2);
      },
    ],
    hard: [
      // x² − 4x − 96 = 0
      (rng) => {
        const r1 = signed(rng, 3, 9);
        const r2 = signed(rng, 10, 15);
        return parts(monic(r1, r2), num(0), r1, r2);
      },
      // 3x² − 15x + 18 = 0
      (rng) => {
        const k = randomInt(rng, 2, 5);
        const [r1, r2] = rootPair(6, 24, rng);
        return parts(plus(plusTimes(times(k, square(X)), -k * (r1 + r2), X), k * r1 * r2), num(0), r1, r2);
      },
      // 2x² − 5x + 2 = 0: корни r и m/a
      (rng) => {
        const a = pick([2, 3], rng);
        const r = signed(rng, 1, 5);
        const m = pick(a === 2 ? [1, 3, 5] : [1, 2, 4, 5], rng) * (rng() < 0.5 ? -1 : 1);
        return parts(plus(plusTimes(times(a, square(X)), -(m + a * r), X), r * m), num(0), r, fraction(m, a));
      },
    ],
  },

  power: {
    easy: [
      // x³ = 64
      (rng) => {
        const f = withSign(pick(ROOT_FACTS, rng), rng);
        return parts(pow(X, num(f.exp)), num(f.value), ...powerRoots(f));
      },
    ],
    medium: [
      // 3x² = 75
      (rng) => {
        const f = withSign(pick(SMALL_ROOT_FACTS, rng), rng);
        const k = randomInt(rng, 2, 5);
        return parts(times(k, pow(X, num(f.exp))), num(k * f.value), ...powerRoots(f));
      },
      // x³ + 5 = 32
      (rng) => {
        const f = withSign(pick(SMALL_ROOT_FACTS, rng), rng);
        const b = signed(rng, 1, 20);
        return parts(plus(pow(X, num(f.exp)), b), num(f.value + b), ...powerRoots(f));
      },
      // (x − 2)² = 49
      (rng) => {
        const f = withSign(pick(SQUARES_AND_CUBES, rng), rng);
        const a = signed(rng, 1, 9);
        return parts(pow(plus(X, a), num(f.exp)), num(f.value), ...powerRoots(f).map((r) => r - a));
      },
    ],
    hard: [
      // 2(x + 1)³ = 54
      (rng) => {
        const f = withSign(pick(SQUARES_AND_CUBES, rng), rng);
        const k = randomInt(rng, 2, 5);
        const a = signed(rng, 1, 9);
        return parts(times(k, pow(plus(X, a), num(f.exp))), num(k * f.value), ...powerRoots(f).map((r) => r - a));
      },
      // (2x + 1)² = 25: нечётные r и b дают два целых корня
      (rng) => {
        const r = pick([3, 5, 7, 9, 11], rng);
        const x = signed(rng, 1, 6);
        return parts(square(plus(times(2, X), r - 2 * x)), num(r * r), x, x - r);
      },
      // (3x − 1)³ = 125
      (rng) => {
        const a = randomInt(rng, 2, 5);
        const x = signed(rng, 1, 6);
        const r = signed(rng, 2, 5);
        return parts(pow(plus(times(a, X), r - a * x), num(3)), num(r ** 3), x);
      },
      // x^(3/2) = 27
      (rng) => {
        const { p, q, r } = pick(FRACTIONAL_POWERS, rng);
        return parts(pow(X, ratio(num(p), num(q))), num(r ** p), r ** q);
      },
      // x⁻² = 1/16
      (rng) => {
        const f = pick(SQUARES_AND_CUBES, rng);
        return parts(pow(X, num(-f.exp)), ratio(num(1), num(f.value)), ...powerRoots(f));
      },
    ],
  },

  exponential: {
    easy: [
      // 2ˣ = 32
      (rng) => {
        const f = pick(BASIC_POWERS_AND_ONE, rng);
        return parts(pow(num(f.base), X), num(f.value), f.exp);
      },
    ],
    medium: [
      // 3ˣ⁺² = 81
      (rng) => {
        const f = pick(POWERS, rng);
        const a = signed(rng, 1, 9);
        return parts(pow(num(f.base), plus(X, a)), num(f.value), f.exp - a);
      },
      // 5 · 2ˣ = 40
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        const k = randomInt(rng, 2, 6);
        return parts(times(k, pow(num(f.base), X)), num(k * f.value), f.exp);
      },
      // 2ˣ = 1/8
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        return parts(pow(num(f.base), X), ratio(num(1), num(f.value)), -f.exp);
      },
    ],
    hard: [
      // 8ˣ = 16
      (rng) => {
        const { from, to, exp } = pick(SAME_BASE, rng);
        return parts(pow(num(from), X), num(to), exp);
      },
      // 2³ˣ⁻¹ = 32
      (rng) => {
        const f = pick(POWERS, rng);
        const a = randomInt(rng, 2, 4);
        const x = signed(rng, 1, 4);
        return parts(pow(num(f.base), plus(times(a, X), f.exp - a * x)), num(f.value), x);
      },
      // 4ˣ⁺¹ = 8ˣ
      (rng) => {
        const g = pick([2, 3, 5], rng);
        const k = randomInt(rng, 1, 3);
        const m = pick([1, 2, 3].filter((v) => v !== k), rng);
        const { x, a, b } = balanced(k, m, rng);
        return parts(pow(num(g ** k), plus(X, a)), pow(num(g ** m), plus(X, b)), x);
      },
      // 2ˣ⁺¹ + 2ˣ = 24
      (rng) => {
        const [g, maxX] = pick([[2, 5], [3, 3], [5, 2]] as const, rng);
        const k = randomInt(rng, 1, 2);
        const x = randomInt(rng, 1, maxX);
        const minus = rng() < 0.5;
        const big = pow(num(g), plus(X, k));
        const small = pow(num(g), X);
        return parts(
          minus ? difference(big, small) : sum(big, small),
          num((g ** k + (minus ? -1 : 1)) * g ** x),
          x,
        );
      },
    ],
  },

  logarithmic: {
    easy: [
      // log₂ 32 = x
      (rng) => {
        const f = pick(BASIC_POWERS_AND_ONE, rng);
        return parts(log(num(f.base), num(f.value)), X, f.exp);
      },
      // log₃ x = 4
      (rng) => {
        const f = pick(BASIC_POWERS_AND_ONE, rng);
        return parts(log(num(f.base), X), num(f.exp), f.value);
      },
    ],
    medium: [
      // log₂(x − 3) = 4
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        const a = signed(rng, 1, 20);
        return parts(log(num(f.base), plus(X, a)), num(f.exp), f.value - a);
      },
      // logₓ 125 = 3
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        return parts(log(X, num(f.value)), num(f.exp), f.base);
      },
      // 3 log₂ x = 12
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        const k = randomInt(rng, 2, 5);
        return parts(times(k, log(num(f.base), X)), num(k * f.exp), f.value);
      },
      // log₂(1/8) = x
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        return parts(log(num(f.base), ratio(num(1), num(f.value))), X, -f.exp);
      },
    ],
    hard: [
      // log₅(4x + 5) = 2
      (rng) => {
        const f = pick(BASIC_POWERS, rng);
        const a = randomInt(rng, 2, 9);
        const x = randomInt(rng, 1, 12);
        return parts(log(num(f.base), plus(times(a, X), f.value - a * x)), num(f.exp), x);
      },
      // log₆ x + log₆(x + 5) = 2: второй корень квадратного уравнения отрицательный и не подходит
      (rng) => {
        const { base, exp, x, a } = pick(LOG_SUMS, rng);
        return parts(sum(log(num(base), X), log(num(base), plus(X, a))), num(exp), x);
      },
      // log₄ 8 = x
      (rng) => {
        const { from, to, exp } = pick(SAME_BASE, rng);
        return parts(log(num(from), num(to)), X, exp);
      },
      // log₈ x = 2/3
      (rng) => {
        const { from, to, exp } = pick(SAME_BASE, rng);
        return parts(log(num(from), X), fractionExpr(exp), to);
      },
      // log₂(log₃ x) = 1
      (rng) => {
        const { b, c, n, x } = pick(NESTED_LOGS, rng);
        return parts(log(num(b), log(num(c), X)), num(n), x);
      },
    ],
  },

  radical: {
    easy: [
      // √x = 9
      (rng) => {
        const r = randomInt(rng, 2, 12);
        return parts(root(2, X), num(r), r * r);
      },
      // ∛x = 4
      (rng) => {
        const r = pick([2, 3, 4, 5, 10], rng);
        return parts(root(3, X), num(r), r ** 3);
      },
      // √(x + 5) = 6
      (rng) => {
        const r = randomInt(rng, 2, 10);
        const a = signed(rng, 1, 20);
        return parts(root(2, plus(X, a)), num(r), r * r - a);
      },
    ],
    medium: [
      // √(3x + 4) = 5
      (rng) => {
        const a = randomInt(rng, 2, 9);
        const r = randomInt(rng, 2, 12);
        const x = randomInt(rng, 1, 12);
        return parts(root(2, plus(times(a, X), r * r - a * x)), num(r), x);
      },
      // 2√x + 3 = 11
      (rng) => {
        const k = randomInt(rng, 2, 5);
        const r = randomInt(rng, 2, 10);
        const b = signed(rng, 1, 20);
        return parts(plus(times(k, root(2, X)), b), num(k * r + b), r * r);
      },
      // ∛(x − 2) = 3
      (rng) => {
        const r = signed(rng, 2, 5);
        const a = signed(rng, 1, 20);
        return parts(root(3, plus(X, a)), num(r), r ** 3 - a);
      },
    ],
    hard: [
      // √(x + 6) = x: значения корня r и 1 − r, второе отрицательное — посторонний корень
      (rng) => {
        const r = randomInt(rng, 2, 9);
        const b = signed(rng, 0, 9);
        const x = r - b;
        return parts(root(2, plus(X, r * r - x)), plus(X, b), x);
      },
      // √(5x − 6) = x: корни квадратного уравнения r и a − r, отрицательный — посторонний
      (rng) => {
        const a = randomInt(rng, 2, 9);
        const r = randomInt(rng, 2, 9);
        const left = root(2, plus(times(a, X), r * r - a * r));
        return a - r >= 0 ? parts(left, X, r, a - r) : parts(left, X, r);
      },
      // √(x² + 7) = x + 1
      (rng) => {
        const b = signed(rng, 1, 5);
        const x = randomInt(rng, Math.max(1, 1 - b), 12);
        return parts(root(2, plus(square(X), 2 * b * x + b * b)), plus(X, b), x);
      },
    ],
  },
};

export function generateEquation(type: EquationType, level: EquationLevel, rng: Rng): Equation {
  return { type, ...pick(TEMPLATES[type][level], rng)(rng) };
}

/** Примеры в списке типов (design.md «Экран режима»). */
export const EQUATION_EXAMPLES: Record<EquationType, Equation> = {
  linear: { type: 'linear', ...parts(plus(times(3, X), 5), num(20), 5) },
  quadratic: { type: 'quadratic', ...parts(monic(2, 3), num(0), 2, 3) },
  power: { type: 'power', ...parts(pow(X, num(3)), num(27), 3) },
  exponential: { type: 'exponential', ...parts(pow(num(2), X), num(32), 5) },
  logarithmic: { type: 'logarithmic', ...parts(log(num(2), X), num(5), 32) },
  radical: { type: 'radical', ...parts(root(2, plus(X, 7)), num(4), 9) },
};

export const equationTokens = ({ left, right }: Equation): Token[] => [...tokens(left), ' = ', ...tokens(right)];

/** Ответ: «x = 5», «x = ±7» или отдельно «x₁ = 2» и «x₂ = 3». */
export function answerTokens(roots: readonly Fraction[]): Token[][] {
  const [first, second] = roots.map((r) => tokens(fractionExpr(r)));
  if (!second) return [['x', ' = ', ...first!]];
  if (roots[0]!.n === -roots[1]!.n && roots[0]!.d === roots[1]!.d) return [['x', ' = ', '±', ...second]];
  return [first!, second].map((value, i) => ['x', { sub: [String(i + 1)] }, ' = ', ...value]);
}
