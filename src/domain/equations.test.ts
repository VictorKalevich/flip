import { describe, expect, it } from 'vitest';
import {
  EQUATION_EXAMPLES,
  EQUATION_LEVELS,
  EQUATION_TYPES,
  type Equation,
  type EquationLevel,
  type EquationType,
  answerTokens,
  equationTokens,
  generateEquation,
} from './equations';
import { type Expr, plainText } from './mathExpr';
import { mulberry32 } from './rng';

/** Значение выражения при x; вне области определения — NaN. */
function value(e: Expr, x: number): number {
  switch (e.kind) {
    case 'num':
      return e.value;
    case 'x':
      return x;
    case 'sum':
      return value(e.left, x) + (e.minus ? -1 : 1) * value(e.right, x);
    case 'product':
      return value(e.left, x) * value(e.right, x);
    case 'ratio':
      return value(e.left, x) / value(e.right, x);
    case 'pow':
      return value(e.base, x) ** value(e.exp, x);
    case 'log': {
      const base = value(e.base, x);
      const arg = value(e.arg, x);
      return base > 0 && base !== 1 && arg > 0 ? Math.log(arg) / Math.log(base) : NaN;
    }
    case 'root':
      return e.degree === 2 ? Math.sqrt(value(e.arg, x)) : Math.cbrt(value(e.arg, x));
  }
}

function holds(eq: Equation, x: number): boolean {
  const l = value(eq.left, x);
  const r = value(eq.right, x);
  if (!Number.isFinite(l) || !Number.isFinite(r)) return false;
  // Степень положительного числа не бывает нулём: ноль — потеря точности при большом отрицательном x. По той же
  // причине допуск для показательных только относительный.
  if (eq.type === 'exponential' && (l === 0 || r === 0)) return false;
  const scale = Math.max(Math.abs(l), Math.abs(r), eq.type === 'exponential' ? 0 : 1);
  return Math.abs(l - r) <= 1e-9 * scale;
}

/** Целые −300…300 и дроби со знаменателем 2–5 до ±20. */
const CANDIDATES = [
  ...new Set(
    [1, 2, 3, 4, 5].flatMap((d) => {
      const max = d === 1 ? 300 : 20 * d;
      return Array.from({ length: 2 * max + 1 }, (_, i) => (i - max) / d);
    }),
  ),
];

function solutions(eq: Equation): number[] {
  const found = CANDIDATES.filter((x) => holds(eq, x));
  const big = eq.roots.map((r) => r.n / r.d).filter((x) => !found.includes(x) && holds(eq, x));
  return [...found, ...big].sort((a, b) => a - b);
}

function nodes(e: Expr): Expr[] {
  switch (e.kind) {
    case 'num':
    case 'x':
      return [e];
    case 'sum':
    case 'product':
    case 'ratio':
      return [e, ...nodes(e.left), ...nodes(e.right)];
    case 'pow':
      return [e, ...nodes(e.base), ...nodes(e.exp)];
    case 'log':
      return [e, ...nodes(e.base), ...nodes(e.arg)];
    case 'root':
      return [e, ...nodes(e.arg)];
  }
}

const text = (eq: Equation) => plainText(equationTokens(eq));
const hasX = (e: Expr) => nodes(e).some((n) => n.kind === 'x');

/** По записи уравнения видно, какого оно типа. */
const LOOKS_LIKE: Record<EquationType, (all: Expr[]) => boolean> = {
  linear: (all) => all.every((n) => !['pow', 'log', 'root'].includes(n.kind)),
  quadratic: (all) =>
    all.some((n) => (n.kind === 'pow' && n.base.kind === 'x') || (n.kind === 'product' && hasX(n.left) && hasX(n.right))),
  power: (all) => all.some((n) => n.kind === 'pow' && hasX(n.base)) && all.every((n) => n.kind !== 'pow' || !hasX(n.exp)),
  exponential: (all) => all.some((n) => n.kind === 'pow' && hasX(n.exp)),
  logarithmic: (all) => all.some((n) => n.kind === 'log'),
  radical: (all) => all.some((n) => n.kind === 'root' && hasX(n.arg)),
};

const PAIRS = EQUATION_TYPES.flatMap((type) => EQUATION_LEVELS.map((level) => [type, level] as [EquationType, EquationLevel]));

describe.each(PAIRS)('%s, %s', (type, level) => {
  const rng = mulberry32(2026);
  const equations = Array.from({ length: 300 }, () => generateEquation(type, level, rng));

  it('ответ — все корни и только они (007 SC-001)', () => {
    const wrong = equations.flatMap((eq) => {
      const roots = eq.roots.map((r) => r.n / r.d);
      const real = solutions(eq);
      return JSON.stringify(real) === JSON.stringify(roots) ? [] : [`${text(eq)}: ${roots} вместо ${real}`];
    });
    expect(wrong).toEqual([]);
  });

  it('1–2 корня по возрастанию, дроби несократимы и только в сложных (007 FR-005)', () => {
    const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
    const maxDenominator = level === 'hard' ? 5 : 1;
    const bad = equations.filter(
      ({ roots }) =>
        roots.length < 1 ||
        roots.length > 2 ||
        roots.some(
          ({ n, d }) =>
            !Number.isInteger(n) || Object.is(n, -0) || d < 1 || d > maxDenominator || gcd(Math.abs(n), d) !== 1,
        ),
    );
    expect(bad.map(text)).toEqual([]);
  });

  it('запись соответствует типу, числа целые и не больше 10 000', () => {
    const bad = equations.filter((eq) => {
      const all = [...nodes(eq.left), ...nodes(eq.right)];
      const numbers = all.flatMap((n) => (n.kind === 'num' ? [n.value] : []));
      return eq.type !== type || !LOOKS_LIKE[type](all) || numbers.some((n) => !Number.isInteger(n) || Math.abs(n) > 10_000);
    });
    expect(bad.map(text)).toEqual([]);
  });

  it('не меньше 20 разных (007 SC-002)', () => {
    expect(new Set(equations.map(text)).size).toBeGreaterThanOrEqual(20);
  });
});

describe('примеры типов', () => {
  it('у каждого типа — пример с верным ответом', () => {
    expect(Object.keys(EQUATION_EXAMPLES)).toEqual([...EQUATION_TYPES]);
    expect(EQUATION_TYPES.map((t) => text(EQUATION_EXAMPLES[t]))).toEqual([
      '3x + 5 = 20',
      'x^2 − 5x + 6 = 0',
      'x^3 = 27',
      '2^x = 32',
      'log_2 x = 5',
      '√(x + 7) = 4',
    ]);
    for (const t of EQUATION_TYPES) {
      const eq = EQUATION_EXAMPLES[t];
      expect(eq.type).toBe(t);
      expect(solutions(eq)).toEqual(eq.roots.map((r) => r.n / r.d));
    }
  });
});

describe('answerTokens', () => {
  const answer = (...roots: Array<[number, number]>) => answerTokens(roots.map(([n, d]) => ({ n, d })));

  it('один корень, противоположные, два разных', () => {
    expect(answer([5, 1])).toEqual([['x', ' = ', '5']]);
    expect(answer([-3, 2])).toEqual([['x', ' = ', '−', '3', '/', '2']]);
    expect(answer([-7, 1], [7, 1])).toEqual([['x', ' = ', '±', '7']]);
    expect(answer([-2, 1], [3, 1])).toEqual([
      ['x', { sub: ['1'] }, ' = ', '−', '2'],
      ['x', { sub: ['2'] }, ' = ', '3'],
    ]);
  });
});
