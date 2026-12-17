import { MARK_COLORS, type Position, type SudokuGame, isSolved, newSudokuGame } from './sudokuGame';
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
  help: SudokuGame['help'];
  colors: string;
  layers: readonly number[];
  depth: number;
  history: number[][];
  future: number[][];
}

/** Ход меняет 1–20 клеток из 81: позиции хранятся разностями с соседней, ближней к текущей. */
const PARTS = ['values', 'notes', 'colors', 'layers'] as const;
const STEP = PARTS.length + 1;

function difference(from: Position, to: Position): number[] {
  const changed = CELLS.filter((cell) => PARTS.some((part) => from[part][cell] !== to[part][cell]));
  return [to.depth, ...changed.flatMap((cell) => [cell, ...PARTS.map((part) => to[part][cell]!)])];
}

function differences(from: Position, positions: readonly Position[]): number[][] {
  return positions.map((to, i) => difference(positions[i - 1] ?? from, to));
}

export function serializeGame(game: SudokuGame): SavedGame {
  const { givens, solution, values, notes, hinted, elapsedMs, help, colors, layers, depth } = game;
  return {
    givens: formatDigits(givens),
    solution: formatDigits(solution),
    values: formatDigits(values),
    notes,
    hinted,
    elapsedMs,
    help,
    colors: formatDigits(colors),
    layers,
    depth,
    history: differences(game, [...game.history].reverse()),
    future: differences(game, game.future),
  };
}

export function serializeGames(games: SudokuGames): Partial<Record<SudokuLevel, SavedGame>> {
  return Object.fromEntries(Object.values(games).map((game) => [game.level, serializeGame(game)]));
}

const isListOf = (data: unknown, max: number): data is number[] =>
  Array.isArray(data) && data.every((n) => Number.isInteger(n) && n >= 0 && n <= max);

const digitsOf = (data: unknown): Digits | null => (typeof data === 'string' ? parseDigits(data) : null);

const LAST_COLOR = MARK_COLORS[MARK_COLORS.length - 1]!;
const MAX_DEPTH = Number.MAX_SAFE_INTEGER;
const isColors = (colors: Digits): boolean => colors.every((color) => color <= LAST_COLOR);

/** Соседняя позиция по разности; null — разность повреждена или меняет условие и подсказки. */
function applied(game: SudokuGame, from: Position, saved: unknown): Position | null {
  if (!isListOf(saved, MAX_DEPTH) || saved.length % STEP !== 1) return null;
  const [values, notes, colors, layers] = PARTS.map((part) => [...from[part]]) as [number[], number[], number[], number[]];
  for (let i = 1; i < saved.length; i += STEP) {
    const [cell, digit, mask, color, layer] = saved.slice(i, i + STEP) as [number, number, number, number, number];
    const fixed = game.givens[cell] !== 0 || game.hinted.includes(cell);
    if (cell >= CELLS.length || digit > 9 || mask > ALL_DIGITS || color > LAST_COLOR) return null;
    if (fixed && digit !== game.values[cell]) return null;
    values[cell] = digit;
    notes[cell] = mask;
    colors[cell] = color;
    layers[cell] = layer;
  }
  return { values, notes, colors, layers, depth: saved[0]! };
}

function positionsOf(game: SudokuGame, saved: unknown): Position[] | null {
  if (!Array.isArray(saved)) return null;
  const positions: Position[] = [];
  for (const step of saved) {
    const next = applied(game, positions[positions.length - 1] ?? game, step);
    if (!next) return null;
    positions.push(next);
  }
  return positions;
}

/** Метки, развилки и история (фича 014): повреждены — игра без них. */
function withHistory(game: SudokuGame, saved: Record<string, unknown>): SudokuGame {
  const colors = digitsOf(saved.colors);
  const { layers, depth } = saved;
  if (!colors || !isColors(colors) || !isListOf(layers, MAX_DEPTH) || layers.length !== CELLS.length) return game;
  if (!isListOf([depth], MAX_DEPTH)) return game;
  const full = { ...game, colors, layers, depth: depth as number };
  const history = positionsOf(full, saved.history);
  const future = positionsOf(full, saved.future);
  return history && future ? { ...full, history: history.reverse(), future } : game;
}

export function parseGame(level: SudokuLevel, data: unknown): SudokuGame | null {
  if (typeof data !== 'object' || data === null) return null;
  const saved = data as Record<string, unknown>;
  const [givens, solution, values] = [digitsOf(saved.givens), digitsOf(saved.solution), digitsOf(saved.values)];
  const { notes, hinted, elapsedMs } = saved;
  if (!givens || !solution || !values || !isFilledRight(solution)) return null;
  if (!givens.every((d, cell) => d === 0 || (d === solution[cell] && d === values[cell]))) return null;
  if (!isListOf(notes, ALL_DIGITS) || notes.length !== CELLS.length) return null;
  if (!isListOf(hinted, CELLS.length - 1) || !hinted.every((cell) => values[cell] === solution[cell])) return null;
  if (typeof elapsedMs !== 'number' || !(elapsedMs >= 0)) return null;
  const help = hinted.length > 0 || saved.help === 'hint' ? 'hint' : saved.help === 'check' ? 'check' : null;
  const game: SudokuGame = { ...newSudokuGame({ level, givens, solution }), values, notes, hinted, elapsedMs, help };
  return isSolved(game) ? null : withHistory(game, saved);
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
