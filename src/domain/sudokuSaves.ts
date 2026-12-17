import { type SudokuGame, isSolved, newSudokuGame } from './sudokuGame';
import { SUDOKU_LEVELS, type SudokuLevel } from './sudokuGenerator';
import { CELLS, type Digits, formatDigits, isFilledRight, parseDigits } from './sudokuGrid';
import { ALL_DIGITS } from './sudokuSolver';

// Незаконченные игры «Судоку», по одной на уровень. Формат — specs/001-memory-cards/contracts/storage.md.

export type SudokuGames = Partial<Record<SudokuLevel, SudokuGame>>;

interface SavedGame {
  givens: string;
  solution: string;
  values: string;
  notes: readonly number[];
  hinted: readonly number[];
  elapsedMs: number;
}

export function serializeGames(games: SudokuGames): Partial<Record<SudokuLevel, SavedGame>> {
  return Object.fromEntries(
    Object.values(games).map(({ level, givens, solution, values, notes, hinted, elapsedMs }) => [
      level,
      { givens: formatDigits(givens), solution: formatDigits(solution), values: formatDigits(values), notes, hinted, elapsedMs },
    ]),
  );
}

const isListOf = (data: unknown, max: number): data is number[] =>
  Array.isArray(data) && data.every((n) => Number.isInteger(n) && n >= 0 && n <= max);

const digitsOf = (data: unknown): Digits | null => (typeof data === 'string' ? parseDigits(data) : null);

function parseGame(level: SudokuLevel, data: unknown): SudokuGame | null {
  if (typeof data !== 'object' || data === null) return null;
  const saved = data as Record<string, unknown>;
  const [givens, solution, values] = [digitsOf(saved.givens), digitsOf(saved.solution), digitsOf(saved.values)];
  const { notes, hinted, elapsedMs } = saved;
  if (!givens || !solution || !values || !isFilledRight(solution)) return null;
  if (!givens.every((d, cell) => d === 0 || (d === solution[cell] && d === values[cell]))) return null;
  if (!isListOf(notes, ALL_DIGITS) || notes.length !== CELLS.length) return null;
  if (!isListOf(hinted, CELLS.length - 1) || !hinted.every((cell) => values[cell] === solution[cell])) return null;
  if (typeof elapsedMs !== 'number' || !(elapsedMs >= 0)) return null;
  const game = { ...newSudokuGame({ level, givens, solution }), values, notes, hinted, elapsedMs };
  return isSolved(game) ? null : game;
}

/** Повреждённая игра пропускается, остальные читаются. */
export function parseGames(raw: string | null): SudokuGames {
  let data: unknown;
  try {
    data = JSON.parse(raw ?? '');
  } catch {
    return {};
  }
  const saved = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
  return Object.fromEntries(
    SUDOKU_LEVELS.flatMap((level) => {
      const game = parseGame(level, saved[level]);
      return game ? [[level, game]] : [];
    }),
  );
}
