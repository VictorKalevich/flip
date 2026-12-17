import type { Rng } from './rng';

// Ход игры с задачами — «Уравнения» и «Геометрия»: показать ответ, дальше, назад, серия, время
// (specs/007-mental-equations, 008-previous-equation, 015-equations-more, 018-school-geometry). Какая задача следующая,
// решает игра.

export const TASK_LEVELS = ['easy', 'medium', 'hard'] as const;
export type TaskLevel = (typeof TASK_LEVELS)[number];

export interface TaskSource<T> {
  create: (previous: T | null, rng: Rng) => T;
  /** Одинаковый ключ — та же задача. */
  key: (task: T) => string;
  /** Десять задач с итогом; иначе — без конца. */
  series: boolean;
}

/** Задача в том виде, в каком её видит или оставил игрок. */
export interface TaskView<T> {
  task: T;
  /** Номер задачи с начала игры. */
  number: number;
  revealed: boolean;
  /** Время до показа ответа. */
  elapsedMs: number;
  /** Ответ уже показывали: задача посчитана, время её стоит. */
  counted: boolean;
}

export interface TaskGame<T> extends TaskView<T> {
  /** Ключи последних задач, включая последнюю созданную. */
  recent: readonly string[];
  /** Задачи, к которым можно вернуться, по порядку. */
  past: ReadonlyArray<TaskView<T>>;
  /** После возврата — задачи впереди, до последней созданной. */
  future: ReadonlyArray<TaskView<T>>;
  /** Сколько задач в серии; null — без конца. */
  total: number | null;
}

/** На столько задач можно вернуться от последней (008 FR-001); в серии — к любой. */
const HISTORY_LIMIT = 3;
export const SERIES_LENGTH = 10;
/** Среди стольких последних задач нет повторов (007 FR-007). */
export const RECENT_LIMIT = 10;
/** Больше попыток не нужно: у каждого типа не меньше 20 разных задач. */
const MAX_ATTEMPTS = 50;

function choose<T>(source: TaskSource<T>, previous: T | null, recent: readonly string[], rng: Rng) {
  let task = source.create(previous, rng);
  for (let i = 1; i < MAX_ATTEMPTS && recent.includes(source.key(task)); i++) task = source.create(previous, rng);
  return {
    task,
    recent: [...recent, source.key(task)].slice(-RECENT_LIMIT),
    revealed: false,
    elapsedMs: 0,
    counted: false,
  };
}

const currentView = <T>({ task, number, revealed, elapsedMs, counted }: TaskGame<T>): TaskView<T> => ({
  task,
  number,
  revealed,
  elapsedMs,
  counted,
});

export const newTaskGame = <T>(source: TaskSource<T>, rng: Rng): TaskGame<T> => ({
  ...choose(source, null, [], rng),
  number: 1,
  past: [],
  future: [],
  total: source.series ? SERIES_LENGTH : null,
});

/** После возврата назад — следующая из уже показанных, иначе новая. */
export function nextTask<T>(game: TaskGame<T>, source: TaskSource<T>, rng: Rng): TaskGame<T> {
  const past = [...game.past, currentView(game)].slice(-(game.total ?? HISTORY_LIMIT));
  const [following, ...future] = game.future;
  if (following) return { ...game, ...following, past, future };
  return {
    ...choose(source, game.task, game.recent, rng),
    number: game.number + 1,
    past,
    future: [],
    total: game.total,
  };
}

export function previousTask<T>(game: TaskGame<T>): TaskGame<T> {
  const previous = game.past[game.past.length - 1];
  if (!previous) return game;
  return { ...game, ...previous, past: game.past.slice(0, -1), future: [currentView(game), ...game.future] };
}

export const toggleAnswer = <T>(game: TaskGame<T>): TaskGame<T> => ({ ...game, revealed: !game.revealed, counted: true });

export const addThinking = <T>(game: TaskGame<T>, ms: number): TaskGame<T> =>
  game.counted ? game : { ...game, elapsedMs: game.elapsedMs + ms };

/** Последняя задача серии. */
export const isLast = <T>({ number, total }: TaskGame<T>): boolean => number === total;

/** Все задачи серии — для итога. */
export const seriesViews = <T>(game: TaskGame<T>): Array<TaskView<T>> => [...game.past, currentView(game), ...game.future];
