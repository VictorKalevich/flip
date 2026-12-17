import type { SudokuLevel, SudokuPuzzle } from './sudokuGenerator';
import { CELLS, type Digits, PEERS } from './sudokuGrid';
import { easiestCell } from './sudokuLogic';
import { ALL_DIGITS, digitBit } from './sudokuSolver';

// Ход игры «Судоку» (specs/009-sudoku/data-model.md, SudokuGame).

interface Position {
  /** Условие, поставленные игроком и открытые подсказкой цифры. */
  values: Digits;
  /** Пометки клетки — биты цифр; у заполненной клетки 0. */
  notes: readonly number[];
}

export interface SudokuGame extends SudokuPuzzle, Position {
  /** Клетки, открытые подсказкой: их не изменить. */
  hinted: readonly number[];
  /** Показан ответ — игра закончена. */
  revealed: boolean;
  elapsedMs: number;
  /** Состояния до каждого хода, по порядку. */
  history: readonly Position[];
}

export const newSudokuGame = (puzzle: SudokuPuzzle): SudokuGame => ({
  ...puzzle,
  values: puzzle.givens,
  notes: CELLS.map(() => 0),
  hinted: [],
  revealed: false,
  elapsedMs: 0,
  history: [],
});

export const isSolved = ({ values, solution }: SudokuGame): boolean => values.every((d, cell) => d === solution[cell]);
export const isFinished = (game: SudokuGame): boolean => game.revealed || isSolved(game);
/** Была помощь — игра сыграна, но не засчитывается как решённая (009 FR-011, 010 FR-009). */
export const isAssisted = (game: SudokuGame): boolean => game.revealed || game.hinted.length > 0;
/** Выписывать пометки вручную на этих уровнях — сотни нажатий (FR-007). */
export const usesAutoNotes = (level: SudokuLevel): boolean => level !== 'easy' && level !== 'medium';

/** Что видно на поле. */
export const shownDigits = (game: SudokuGame): Digits => (game.revealed ? game.solution : game.values);

const isLocked = (game: SudokuGame, cell: number): boolean =>
  game.givens[cell] !== 0 || game.hinted.includes(cell) || isFinished(game);

const replaceAt = <T>(items: readonly T[], at: number, item: T): T[] => items.map((old, i) => (i === at ? item : old));

/** Цифра в клетке; такая же пометка в связанных клетках больше не нужна. */
const withDigit = ({ values, notes }: Position, cell: number, digit: number): Position => ({
  values: replaceAt(values, cell, digit),
  notes: notes.map((mask, c) => (c === cell ? 0 : PEERS[cell]!.includes(c) ? mask & ~digitBit(digit) : mask)),
});

const move = (game: SudokuGame, next: Partial<Position>): SudokuGame => ({
  ...game,
  ...next,
  history: [...game.history, { values: game.values, notes: game.notes }],
});

/** Повторное нажатие той же цифры стирает её. */
export function enterDigit(game: SudokuGame, cell: number, digit: number): SudokuGame {
  if (isLocked(game, cell)) return game;
  return game.values[cell] === digit ? eraseCell(game, cell) : move(game, withDigit(game, cell, digit));
}

export function toggleNote(game: SudokuGame, cell: number, digit: number): SudokuGame {
  if (isLocked(game, cell) || game.values[cell] !== 0) return game;
  return move(game, { notes: replaceAt(game.notes, cell, game.notes[cell]! ^ digitBit(digit)) });
}

/** Стирает цифру, а в клетке без цифры — пометки. */
export function eraseCell(game: SudokuGame, cell: number): SudokuGame {
  if (isLocked(game, cell)) return game;
  if (game.values[cell] !== 0) return move(game, { values: replaceAt(game.values, cell, 0) });
  return game.notes[cell] === 0 ? game : move(game, { notes: replaceAt(game.notes, cell, 0) });
}

/** Все возможные по правилам цифры — во все пустые клетки. */
export function fillNotes(game: SudokuGame): SudokuGame {
  if (isFinished(game)) return game;
  const notes = CELLS.map((cell) =>
    game.values[cell] ? 0 : PEERS[cell]!.reduce((mask, p) => (game.values[p] ? mask & ~digitBit(game.values[p]!) : mask), ALL_DIGITS),
  );
  return notes.every((mask, cell) => mask === game.notes[cell]) ? game : move(game, { notes });
}

export const hasNotes = (game: SudokuGame): boolean => game.notes.some((mask) => mask !== 0);

/** Убирает все пометки, цифры остаются. */
export const clearNotes = (game: SudokuGame): SudokuGame =>
  isFinished(game) || !hasNotes(game) ? game : move(game, { notes: game.notes.map(() => 0) });

export function undo(game: SudokuGame): SudokuGame {
  const previous = game.history[game.history.length - 1];
  return previous && !isFinished(game) ? { ...game, ...previous, history: game.history.slice(0, -1) } : game;
}

/** Где открыть подсказку: выбранная пустая или неверная клетка, первая неверная, самая лёгкая из пустых (US4). */
export function hintCell(game: SudokuGame, selected: number | null): number {
  const { values, solution } = game;
  if (selected !== null && values[selected] !== solution[selected]) return selected;
  const wrong = values.findIndex((d, cell) => d !== 0 && d !== solution[cell]);
  return wrong >= 0 ? wrong : (easiestCell(values) ?? values.indexOf(0));
}

const samePosition = (a: Position, b: Position): boolean =>
  CELLS.every((cell) => a.values[cell] === b.values[cell] && a.notes[cell] === b.notes[cell]);

/** Открывает верную цифру. Она вносится и в историю: отмена возвращает ходы, но увиденное не убирает. */
export function openHint(game: SudokuGame, cell: number): SudokuGame {
  if (isLocked(game, cell)) return game;
  const current = withDigit(game, cell, game.solution[cell]!);
  const history = game.history.map((position) => withDigit(position, cell, game.solution[cell]!));
  const steps = history.filter((position, i) => !samePosition(position, history[i + 1] ?? current));
  return { ...game, ...current, hinted: [...game.hinted, cell], history: steps };
}

export const revealAnswer = (game: SudokuGame): SudokuGame => ({ ...game, revealed: true });

export const addTime = (game: SudokuGame, ms: number): SudokuGame =>
  isFinished(game) ? game : { ...game, elapsedMs: game.elapsedMs + ms };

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
