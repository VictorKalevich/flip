import { type Equation, type EquationLevel, type EquationType, equationLines, generateEquation } from './equations';
import { plainText } from './mathExpr';
import { type Rng, pick } from './rng';

// Ход игры «Уравнения» (specs/007-mental-equations/data-model.md, EquationGame; предыдущие задачи —
// specs/008-previous-equation/plan.md; серия и время — specs/015-equations-more/plan.md).

export interface EquationOptions {
  /** Отмеченные типы; для игры нужен хотя бы один. */
  equationTypes: readonly EquationType[];
  equationLevel: EquationLevel;
  /** Десять задач с итогом; иначе — без конца. */
  equationSeries: boolean;
}

/** Задача в том виде, в каком её видит или оставил игрок. */
export interface EquationView {
  equation: Equation;
  /** Номер уравнения с начала игры. */
  number: number;
  revealed: boolean;
  /** Время до показа ответа. */
  elapsedMs: number;
  /** Ответ уже показывали: задача посчитана, время её стоит. */
  counted: boolean;
}

export interface EquationGame extends EquationView {
  /** Ключи последних уравнений, включая последнее созданное. */
  recent: readonly string[];
  /** Задачи, к которым можно вернуться, по порядку. */
  past: readonly EquationView[];
  /** После возврата — задачи впереди, до последней созданной. */
  future: readonly EquationView[];
  /** Сколько задач в серии; null — без конца. */
  total: number | null;
}

/** На столько задач можно вернуться от последней (008 FR-001); в серии — к любой. */
const HISTORY_LIMIT = 3;
export const SERIES_LENGTH = 10;
/** Среди стольких последних уравнений нет повторов (FR-007). */
export const RECENT_LIMIT = 10;
/** Больше попыток не нужно: у каждого типа не меньше 20 разных уравнений. */
const MAX_ATTEMPTS = 50;

const equationKey = (equation: Equation) => equationLines(equation).map(plainText).join('; ');

function choose(
  { equationTypes, equationLevel }: EquationOptions,
  previous: EquationType | null,
  recent: readonly string[],
  rng: Rng,
): Pick<EquationGame, 'equation' | 'recent' | 'revealed' | 'elapsedMs' | 'counted'> {
  // Чередование типов: каждый раз сначала нужно выбрать способ решения (research.md, R1).
  const types = equationTypes.length > 1 ? equationTypes.filter((t) => t !== previous) : equationTypes;
  let equation = generateEquation(pick(types, rng), equationLevel, rng);
  for (let i = 1; i < MAX_ATTEMPTS && recent.includes(equationKey(equation)); i++) {
    equation = generateEquation(pick(types, rng), equationLevel, rng);
  }
  return {
    equation,
    recent: [...recent, equationKey(equation)].slice(-RECENT_LIMIT),
    revealed: false,
    elapsedMs: 0,
    counted: false,
  };
}

const currentView = ({ equation, number, revealed, elapsedMs, counted }: EquationGame): EquationView => ({
  equation,
  number,
  revealed,
  elapsedMs,
  counted,
});

export const newEquationGame = (options: EquationOptions, rng: Rng): EquationGame => ({
  ...choose(options, null, [], rng),
  number: 1,
  past: [],
  future: [],
  total: options.equationSeries ? SERIES_LENGTH : null,
});

/** После возврата назад — следующая из уже показанных, иначе новая. */
export function nextEquation(game: EquationGame, options: EquationOptions, rng: Rng): EquationGame {
  const past = [...game.past, currentView(game)].slice(-(game.total ?? HISTORY_LIMIT));
  const [following, ...future] = game.future;
  if (following) return { ...game, ...following, past, future };
  return {
    ...choose(options, game.equation.type, game.recent, rng),
    number: game.number + 1,
    past,
    future: [],
    total: game.total,
  };
}

export function previousEquation(game: EquationGame): EquationGame {
  const previous = game.past[game.past.length - 1];
  if (!previous) return game;
  return { ...game, ...previous, past: game.past.slice(0, -1), future: [currentView(game), ...game.future] };
}

export const toggleAnswer = (game: EquationGame): EquationGame => ({ ...game, revealed: !game.revealed, counted: true });

export const addThinking = (game: EquationGame, ms: number): EquationGame =>
  game.counted ? game : { ...game, elapsedMs: game.elapsedMs + ms };

/** Последняя задача серии. */
export const isLast = ({ number, total }: EquationGame): boolean => number === total;

/** Все задачи серии — для итога. */
export const seriesViews = (game: EquationGame): EquationView[] => [...game.past, currentView(game), ...game.future];
