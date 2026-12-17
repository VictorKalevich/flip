import { type Equation, type EquationLevel, type EquationType, equationTokens, generateEquation } from './equations';
import { plainText } from './mathExpr';
import { type Rng, pick } from './rng';

// Ход игры «Уравнения» (specs/007-mental-equations/data-model.md, EquationGame; предыдущие задачи —
// specs/008-previous-equation/plan.md).

export interface EquationOptions {
  /** Отмеченные типы; для игры нужен хотя бы один. */
  equationTypes: readonly EquationType[];
  equationLevel: EquationLevel;
}

/** Задача в том виде, в каком её видит или оставил игрок. */
export interface EquationView {
  equation: Equation;
  /** Номер уравнения с начала игры. */
  number: number;
  revealed: boolean;
}

export interface EquationGame extends EquationView {
  /** Ключи последних уравнений, включая последнее созданное. */
  recent: readonly string[];
  /** Задачи, к которым можно вернуться, по порядку. */
  past: readonly EquationView[];
  /** После возврата — задачи впереди, до последней созданной. */
  future: readonly EquationView[];
}

/** На столько задач можно вернуться от последней (008 FR-001). */
const HISTORY_LIMIT = 3;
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

const currentView = ({ equation, number, revealed }: EquationGame): EquationView => ({ equation, number, revealed });

export const newEquationGame = (options: EquationOptions, rng: Rng): EquationGame => ({
  ...choose(options, null, [], rng),
  number: 1,
  revealed: false,
  past: [],
  future: [],
});

/** После возврата назад — следующая из уже показанных, иначе новая. */
export function nextEquation(game: EquationGame, options: EquationOptions, rng: Rng): EquationGame {
  const past = [...game.past, currentView(game)].slice(-HISTORY_LIMIT);
  const [following, ...future] = game.future;
  if (following) return { ...game, ...following, past, future };
  return {
    ...choose(options, game.equation.type, game.recent, rng),
    number: game.number + 1,
    revealed: false,
    past,
    future: [],
  };
}

export function previousEquation(game: EquationGame): EquationGame {
  const previous = game.past[game.past.length - 1];
  if (!previous) return game;
  return { ...game, ...previous, past: game.past.slice(0, -1), future: [currentView(game), ...game.future] };
}

export const toggleAnswer = (game: EquationGame): EquationGame => ({ ...game, revealed: !game.revealed });
