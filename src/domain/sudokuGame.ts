import type { SudokuLevel, SudokuPuzzle } from './sudokuGenerator';
import { CELLS, type Digits, PEERS } from './sudokuGrid';
import { ALL_DIGITS, digitBit } from './sudokuSolver';

// Ход игры «Судоку» (specs/009-sudoku/data-model.md, SudokuGame; развилки, метки и «Вернуть» — specs/014-sudoku-tools).

/** Цвета меток клетки; 0 — без метки. */
export const MARK_COLORS = [1, 2, 3, 4] as const;

export interface Position {
  /** Условие, поставленные игроком и открытые подсказкой цифры. */
  values: Digits;
  /** Пометки клетки — биты цифр; у заполненной клетки 0. */
  notes: readonly number[];
  colors: readonly number[];
  /** После какой развилки поставлена цифра; 0 — до первой. */
  layers: readonly number[];
  /** Сколько развилок открыто. */
  depth: number;
}

/** Чем игроку помогли: проверкой ошибок или подсказкой. */
export type Help = 'check' | 'hint';

export interface SudokuGame extends SudokuPuzzle, Position {
  /** Клетки, открытые подсказкой: их не изменить. */
  hinted: readonly number[];
  help: Help | null;
  /** Показан ответ — игра закончена. */
  revealed: boolean;
  elapsedMs: number;
  /** Состояния до каждого хода, по порядку. */
  history: readonly Position[];
  /** Отменённые состояния, ближнее — первое. */
  future: readonly Position[];
}

const nothing = (): number[] => CELLS.map(() => 0);

export const newSudokuGame = (puzzle: SudokuPuzzle): SudokuGame => ({
  ...puzzle,
  values: puzzle.givens,
  notes: nothing(),
  colors: nothing(),
  layers: nothing(),
  depth: 0,
  hinted: [],
  help: null,
  revealed: false,
  elapsedMs: 0,
  history: [],
  future: [],
});

export const isSolved = ({ values, solution }: SudokuGame): boolean => values.every((d, cell) => d === solution[cell]);
export const isFinished = (game: SudokuGame): boolean => game.revealed || isSolved(game);
/** Была помощь — игра сыграна, но не засчитывается как решённая (009 FR-011, 010 FR-009, 014). */
export const isAssisted = (game: SudokuGame): boolean => game.revealed || game.help !== null;
/** «Заполнить», метки и развилки: на первых двух уровнях они не нужны (009 FR-007, 014 FR-008). */
export const usesExtraTools = (level: SudokuLevel): boolean => level !== 'easy' && level !== 'medium';

/** Что видно на поле. */
export const shownDigits = (game: SudokuGame): Digits => (game.revealed ? game.solution : game.values);

const isLocked = (game: SudokuGame, cell: number): boolean =>
  game.givens[cell] !== 0 || game.hinted.includes(cell) || isFinished(game);

const replaceAt = <T>(items: readonly T[], at: number, item: T): T[] => items.map((old, i) => (i === at ? item : old));

/** Цифра в клетке; такая же пометка в связанных клетках больше не нужна. */
const withDigit = (position: Position, cell: number, digit: number, layer: number): Position => ({
  values: replaceAt(position.values, cell, digit),
  notes: position.notes.map((mask, c) => (c === cell ? 0 : PEERS[cell]!.includes(c) ? mask & ~digitBit(digit) : mask)),
  colors: position.colors,
  layers: replaceAt(position.layers, cell, layer),
  depth: position.depth,
});

const positionOf = ({ values, notes, colors, layers, depth }: Position): Position => ({ values, notes, colors, layers, depth });

const move = (game: SudokuGame, next: Partial<Position>): SudokuGame => ({
  ...game,
  ...next,
  history: [...game.history, positionOf(game)],
  future: [],
});

/** Повторное нажатие той же цифры стирает её. */
export function enterDigit(game: SudokuGame, cell: number, digit: number): SudokuGame {
  if (isLocked(game, cell)) return game;
  return game.values[cell] === digit ? eraseCell(game, cell) : move(game, withDigit(game, cell, digit, game.depth));
}

export function toggleNote(game: SudokuGame, cell: number, digit: number): SudokuGame {
  if (isLocked(game, cell) || game.values[cell] !== 0) return game;
  return move(game, { notes: replaceAt(game.notes, cell, game.notes[cell]! ^ digitBit(digit)) });
}

/** Стирает цифру, а в клетке без цифры — пометки. */
export function eraseCell(game: SudokuGame, cell: number): SudokuGame {
  if (isLocked(game, cell)) return game;
  if (game.values[cell] !== 0) {
    return move(game, { values: replaceAt(game.values, cell, 0), layers: replaceAt(game.layers, cell, 0) });
  }
  return game.notes[cell] === 0 ? game : move(game, { notes: replaceAt(game.notes, cell, 0) });
}

/** Возможные по правилам цифры пустой клетки. */
const possible = (values: Digits, cell: number): number =>
  PEERS[cell]!.reduce((mask, p) => (values[p] ? mask & ~digitBit(values[p]!) : mask), ALL_DIGITS);

const isBare = (game: SudokuGame, cell: number): boolean => game.values[cell] === 0 && game.notes[cell] === 0;

/** Есть пустые клетки без пометок, в которых что-то возможно. */
export const canFillNotes = (game: SudokuGame): boolean =>
  !isFinished(game) && CELLS.some((cell) => isBare(game, cell) && possible(game.values, cell) !== 0);

/** Все возможные цифры — в пустые клетки без пометок; пометки игрока остаются. */
export function fillNotes(game: SudokuGame): SudokuGame {
  if (!canFillNotes(game)) return game;
  return move(game, { notes: game.notes.map((mask, cell) => (isBare(game, cell) ? possible(game.values, cell) : mask)) });
}

export const hasNotes = (game: SudokuGame): boolean => game.notes.some((mask) => mask !== 0);

/** Убирает все пометки, цифры остаются. */
export const clearNotes = (game: SudokuGame): SudokuGame =>
  isFinished(game) || !hasNotes(game) ? game : move(game, { notes: nothing() });

/** Метка клетки; та же ещё раз или 0 — снимает. */
export function setColor(game: SudokuGame, cell: number, color: number): SudokuGame {
  const next = game.colors[cell] === color ? 0 : color;
  return isFinished(game) || game.colors[cell] === next ? game : move(game, { colors: replaceAt(game.colors, cell, next) });
}

export const hasColors = (game: SudokuGame): boolean => game.colors.some((color) => color !== 0);

export const clearColors = (game: SudokuGame): SudokuGame =>
  isFinished(game) || !hasColors(game) ? game : move(game, { colors: nothing() });

export function undo(game: SudokuGame): SudokuGame {
  const previous = game.history[game.history.length - 1];
  if (!previous || isFinished(game)) return game;
  return { ...game, ...previous, history: game.history.slice(0, -1), future: [positionOf(game), ...game.future] };
}

export function redo(game: SudokuGame): SudokuGame {
  const next = game.future[0];
  if (!next || isFinished(game)) return game;
  return { ...game, ...next, history: [...game.history, positionOf(game)], future: game.future.slice(1) };
}

/** Запоминает поле, чтобы попробовать цифру и вернуться (014 US1). */
export const fork = (game: SudokuGame): SudokuGame => (isFinished(game) ? game : move(game, { depth: game.depth + 1 }));

/** Поле на момент последней открытой развилки: после неё глубина у всех ходов больше. */
function forkPoint({ history, depth }: SudokuGame): Position | null {
  for (let i = history.length - 1; i >= 0; i--) if (history[i]!.depth < depth) return history[i]!;
  return null;
}

export const canReturn = (game: SudokuGame): boolean => !isFinished(game) && forkPoint(game) !== null;

/** Возврат к развилке — тоже ход: его можно отменить. */
export function returnToFork(game: SudokuGame): SudokuGame {
  const point = forkPoint(game);
  return point && !isFinished(game) ? move(game, point) : game;
}

const samePosition = (a: Position, b: Position): boolean =>
  a.depth === b.depth &&
  (['values', 'notes', 'colors', 'layers'] as const).every((part) => CELLS.every((cell) => a[part][cell] === b[part][cell]));

/** Открывает верную цифру. Она вносится и в историю: отмена возвращает ходы, но увиденное не убирает. */
export function openHint(game: SudokuGame, cell: number): SudokuGame {
  if (isLocked(game, cell)) return game;
  const opened = (position: Position) => withDigit(position, cell, game.solution[cell]!, 0);
  const current = opened(game);
  const history = game.history.map(opened);
  const future = game.future.map(opened);
  return {
    ...game,
    ...current,
    hinted: [...game.hinted, cell],
    help: 'hint',
    history: history.filter((position, i) => !samePosition(position, history[i + 1] ?? current)),
    future: future.filter((position, i) => !samePosition(position, future[i - 1] ?? current)),
  };
}

export const withHelp = (game: SudokuGame, help: Help): SudokuGame =>
  game.help === 'hint' || game.help === help ? game : { ...game, help };

export const revealAnswer = (game: SudokuGame): SudokuGame => ({ ...game, revealed: true });

export const addTime = (game: SudokuGame, ms: number): SudokuGame =>
  isFinished(game) ? game : { ...game, elapsedMs: game.elapsedMs + ms };

/** Неверные цифры: их показывает проверка (014 US6). */
export const wrongCells = ({ values, solution }: SudokuGame): readonly boolean[] =>
  values.map((digit, cell) => digit !== 0 && digit !== solution[cell]);

/** Клетки с повтором; на «Лёгком» — ещё и с неверной цифрой: новичок сразу видит, что ошибся (FR-009). */
export function errorCells(game: SudokuGame): readonly boolean[] {
  const digits = shownDigits(game);
  return digits.map(
    (digit, cell) =>
      digit !== 0 &&
      (PEERS[cell]!.some((p) => digits[p] === digit) || (game.level === 'easy' && digit !== game.solution[cell])),
  );
}

/** Сколько раз ещё поставить цифры от 1 до 9. */
export function digitsLeft(game: SudokuGame): readonly number[] {
  const digits = shownDigits(game);
  return CELLS.slice(1, 10).map((digit) => Math.max(0, 9 - digits.filter((d) => d === digit).length));
}
