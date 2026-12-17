import { EXAMPLES, type Fraction, type Parts, TEMPLATES, fractionExpr } from './equationTemplates';
import { type Token, num, tokens } from './mathExpr';
import { type Rng, pick } from './rng';
import { TASK_LEVELS, type TaskLevel } from './taskGame';

// Уравнения для решения в уме (specs/007-mental-equations, specs/015-equations-more). Как они создаются —
// equationTemplates.ts.

export const EQUATION_TYPES = [
  'linear',
  'quadratic',
  'power',
  'exponential',
  'logarithmic',
  'radical',
  'modulus',
  'rational',
  'system',
] as const;
export type EquationType = (typeof EQUATION_TYPES)[number];

export const EQUATION_LEVELS = TASK_LEVELS;
export type EquationLevel = TaskLevel;

export interface Equation extends Parts {
  type: EquationType;
}

export function generateEquation(type: EquationType, level: EquationLevel, rng: Rng): Equation {
  return { type, ...pick(TEMPLATES[type][level], rng)(rng) };
}

export const EQUATION_EXAMPLES = Object.fromEntries(
  EQUATION_TYPES.map((type) => [type, { type, ...EXAMPLES[type] }]),
) as Record<EquationType, Equation>;

export const lineTokens = ([left, right]: Parts['steps'][number]['equations'][number]): Token[] => [
  ...tokens(left),
  ' = ',
  ...tokens(right),
];

/** Запись уравнения; у системы — две строки. */
export const equationLines = ({ left, right, second }: Equation): Token[][] =>
  [[left, right] as const, ...(second ? [second] : [])].map(lineTokens);

/** Ответ: «x = 5», «x = ±7» или отдельно «x₁ = 2» и «x₂ = 3». */
export function answerTokens(roots: readonly Fraction[]): Token[][] {
  const [first, second] = roots.map((r) => tokens(fractionExpr(r)));
  if (!second) return [['x', ' = ', ...first!]];
  if (roots[0]!.n === -roots[1]!.n && roots[0]!.d === roots[1]!.d) return [['x', ' = ', '±', ...second]];
  return [first!, second].map((value, i) => ['x', { sub: [String(i + 1)] }, ' = ', ...value]);
}

/** Ответ уравнения; у системы — «x = 4» и «y = 3». */
export const answersOf = ({ roots, y }: Equation): Token[][] =>
  y === undefined ? answerTokens(roots) : [...answerTokens(roots), ['y', ' = ', ...tokens(num(y))]];
