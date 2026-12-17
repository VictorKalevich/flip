import { describe, expect, it } from 'vitest';
import {
  EQUATION_EXAMPLES,
  EQUATION_LEVELS,
  EQUATION_TYPES,
  type Equation,
  type EquationLevel,
  type EquationType,
  answerTokens,
  answersOf,
  equationLines,
  generateEquation,
} from './equations';
import { type Expr, plainText, tokens } from './mathExpr';
import { mulberry32 } from './rng';

/** Значение выражения при x и y; вне области определения — NaN. */
function value(e: Expr, x: number, y = NaN): number {
  const at = (part: Expr) => value(part, x, y);
  switch (e.kind) {
    case 'num':
      return e.value;
    case 'x':
      return x;
    case 'y':
      return y;
    case 'sum':
      return at(e.left) + (e.minus ? -1 : 1) * at(e.right);
    case 'product':
      return at(e.left) * at(e.right);
    case 'ratio':
      return at(e.left) / at(e.right);
    case 'pow':
      return at(e.base) ** at(e.exp);
    case 'log': {
      const base = at(e.base);
      const arg = at(e.arg);
      return base > 0 && base !== 1 && arg > 0 ? Math.log(arg) / Math.log(base) : NaN;
    }
    case 'root':
      return e.degree === 2 ? Math.sqrt(at(e.arg)) : Math.cbrt(at(e.arg));
    case 'abs':
      return Math.abs(at(e.arg));
  }
}

function equal(left: Expr, right: Expr, exponential: boolean, x: number, y?: number): boolean {
  const l = value(left, x, y);
  const r = value(right, x, y);
  if (!Number.isFinite(l) || !Number.isFinite(r)) return false;
  // Степень положительного числа не бывает нулём: ноль — потеря точности при большом отрицательном x. По той же
  // причине допуск для показательных только относительный.
  if (exponential && (l === 0 || r === 0)) return false;
  const scale = Math.max(Math.abs(l), Math.abs(r), exponential ? 0 : 1);
  return Math.abs(l - r) <= 1e-9 * scale;
}

const holds = (eq: Equation, x: number): boolean =>
  equal(eq.left, eq.right, eq.type === 'exponential', x, eq.y) &&
  (!eq.second || equal(eq.second[0], eq.second[1], false, x, eq.y));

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
    case 'y':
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
    case 'abs':
      return [e, ...nodes(e.arg)];
  }
}

const text = (eq: Equation) => equationLines(eq).map(plainText).join('; ');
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
  modulus: (all) => all.some((n) => n.kind === 'abs' && hasX(n.arg)),
  rational: (all) => all.some((n) => n.kind === 'ratio' && hasX(n.right)),
  system: (all) => all.some((n) => n.kind === 'y') && all.every((n) => !['pow', 'log', 'root', 'abs', 'ratio'].includes(n.kind)),
};

/** Определитель системы двух линейных уравнений: коэффициенты — по значениям в трёх точках. */
function determinant({ left, right, second }: Equation): number {
  const [f, g] = [[left, right] as const, second!].map(([l, r]) => (x: number, y: number) => value(l, x, y) - value(r, x, y)) as [
    (x: number, y: number) => number,
    (x: number, y: number) => number,
  ];
  const a = (h: typeof f) => h(1, 0) - h(0, 0);
  const b = (h: typeof f) => h(0, 1) - h(0, 0);
  return a(f) * b(g) - b(f) * a(g);
}

const PAIRS = EQUATION_TYPES.flatMap((type) => EQUATION_LEVELS.map((level) => [type, level] as [EquationType, EquationLevel]));

describe.each(PAIRS)('%s, %s', (type, level) => {
  const rng = mulberry32(2026);
  const equations = Array.from({ length: 300 }, () => generateEquation(type, level, rng));

  it('ответ — все корни и только они (007 SC-001)', () => {
    if (type === 'system') {
      for (const eq of equations) {
        expect(Number.isInteger(eq.y), text(eq)).toBe(true);
        expect(holds(eq, eq.roots[0]!.n), text(eq)).toBe(true);
        expect(determinant(eq), text(eq)).not.toBe(0);
      }
      return;
    }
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
      const all = [eq.left, eq.right, ...(eq.second ?? [])].flatMap(nodes);
      const numbers = all.flatMap((n) => (n.kind === 'num' ? [n.value] : []));
      return eq.type !== type || !LOOKS_LIKE[type](all) || numbers.some((n) => !Number.isInteger(n) || Math.abs(n) > 10_000);
    });
    expect(bad.map(text)).toEqual([]);
  });

  it('не меньше 20 разных (007 SC-002)', () => {
    expect(new Set(equations.map(text)).size).toBeGreaterThanOrEqual(20);
  });

  it('разбор: 1–6 действий, каждое верно, последнее — ответ (015 FR-001)', () => {
    const line = ([l, r]: readonly [Expr, Expr]) => plainText([...tokens(l), ' = ', ...tokens(r)]);
    const bad = equations.flatMap((eq) => {
      const problems: string[] = [];
      const { steps } = eq;
      if (steps.length < 1 || steps.length > 6) problems.push(`действий ${steps.length}`);
      const roots = eq.roots.map((r) => r.n / r.d);
      /** Корни, которые разбор называет посторонними. */
      const extraneous = steps.flatMap((s) => (['extraneous', 'zeroDenominator'].includes(s.note) ? s.numbers : []));
      steps.forEach(({ note, equations: lines }, i) => {
        const at = `${i + 1} (${note}): ${lines.map(line).join('; ')}`;
        const correct = (l: Expr, r: Expr, x: number) => equal(l, r, false, x, eq.y);
        for (const x of roots) if (!lines.some(([l, r]) => correct(l, r, x))) problems.push(`${at} — нет корня ${x}`);
        for (const [l, r] of lines) if (![...roots, ...extraneous].some((x) => correct(l, r, x))) problems.push(`${at} — неверно`);
        if (i > 0 && lines.map(line).join() === steps[i - 1]!.equations.map(line).join()) problems.push(`${at} — повтор`);
      });
      const answer = answersOf(eq).length === 1 && roots.length === 2 ? [`x = ${roots[0]}`, `x = ${roots[1]}`] : null;
      const last = steps[steps.length - 1]?.equations.map(line) ?? [];
      const expected = [...eq.roots.map((r) => `x = ${r.n}${r.d > 1 ? `/${r.d}` : ''}`), ...(eq.second ? [`y = ${eq.y}`] : [])];
      const minus = (s: string) => s.replaceAll('−', '-');
      if (last.map(minus).join() !== (answer ?? expected).join()) problems.push(`в конце ${last}, а не ${expected}`);
      for (const x of extraneous) if (roots.includes(x)) problems.push(`посторонним назван корень ${x}`);
      return problems.map((p) => `${text(eq)}: ${p}`);
    });
    expect(bad.slice(0, 12)).toEqual([]);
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
      '|x − 3| = 5',
      '12/x = 3',
      'x + y = 7; x − y = 1',
    ]);
    for (const t of EQUATION_TYPES) {
      const eq = EQUATION_EXAMPLES[t];
      expect(eq.type).toBe(t);
      if (t === 'system') expect(holds(eq, eq.roots[0]!.n)).toBe(true);
      else expect(solutions(eq)).toEqual(eq.roots.map((r) => r.n / r.d));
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

  it('у системы — x и y (015 US2)', () => {
    expect(answersOf(EQUATION_EXAMPLES.system)).toEqual([
      ['x', ' = ', '4'],
      ['y', ' = ', '3'],
    ]);
    expect(answersOf(EQUATION_EXAMPLES.linear)).toEqual(answer([5, 1]));
  });
});

describe('разбор на примерах (015 US1)', () => {
  it('7x − 4 = 31: переносим, делим', () => {
    const rng = mulberry32(3);
    let eq = generateEquation('linear', 'easy', rng);
    while (!/^\d+x − /.test(text(eq))) eq = generateEquation('linear', 'easy', rng);
    expect(eq.steps.map((s) => s.note)).toEqual(['moveNumber', 'divide']);
  });

  it('посторонний корень назван: √(x + 6) = x, |x + 1| = 2x + 5, дробь с нулём в знаменателе', () => {
    const rng = mulberry32(5);
    const notes = (type: EquationType) =>
      new Set(Array.from({ length: 60 }, () => generateEquation(type, 'hard', rng)).flatMap((eq) => eq.steps.map((s) => s.note)));
    expect(notes('radical')).toContain('extraneous');
    expect(notes('modulus')).toContain('extraneous');
    expect(notes('logarithmic')).toContain('extraneous');
    expect(notes('rational')).toContain('zeroDenominator');
  });
});
