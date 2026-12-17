import { type Equation, type EquationLevel, type EquationType, equationTokens, generateEquation } from './equations';
import { plainText } from './mathExpr';
import { type Rng, pick } from './rng';

// Ход игры «Уравнения» (specs/007-mental-equations/data-model.md, EquationGame).

export interface EquationOptions {
  /** Отмеченные типы; для игры нужен хотя бы один. */
  equationTypes: readonly EquationType[];
  equationLevel: EquationLevel;
}

export interface EquationGame {
  equation: Equation;
  /** Номер уравнения с начала игры. */
  number: number;
  revealed: boolean;
  /** Ключи последних уравнений, включая текущее. */
  recent: readonly string[];
}

/** Среди стольких последних уравнений нет повторов (FR-007). */
export const RECENT_LIMIT = 10;
/** Больше попыток не нужно: у каждого типа не меньше 20 разных уравнений. */
const MAX_ATTEMPTS = 50;

const equationKey = (equation: Equation) => plainText(equationTokens(equation));

function choose(
  { equationTypes, equationLevel }: EquationOptions,
  previous: EquationType | null,
  recent: readonly string[],
  rng: Rng,
): Pick<EquationGame, 'equation' | 'recent'> {
  // Чередование типов: каждый раз сначала нужно выбрать способ решения (research.md, R1).
  const types = equationTypes.length > 1 ? equationTypes.filter((t) => t !== previous) : equationTypes;
  let equation = generateEquation(pick(types, rng), equationLevel, rng);
  for (let i = 1; i < MAX_ATTEMPTS && recent.includes(equationKey(equation)); i++) {
    equation = generateEquation(pick(types, rng), equationLevel, rng);
  }
  return { equation, recent: [...recent, equationKey(equation)].slice(-RECENT_LIMIT) };
}

export const newEquationGame = (options: EquationOptions, rng: Rng): EquationGame => ({
  ...choose(options, null, [], rng),
  number: 1,
  revealed: false,
});

export const nextEquation = (game: EquationGame, options: EquationOptions, rng: Rng): EquationGame => ({
  ...choose(options, game.equation.type, game.recent, rng),
  number: game.number + 1,
  revealed: false,
});

export const toggleAnswer = (game: EquationGame): EquationGame => ({ ...game, revealed: !game.revealed });
