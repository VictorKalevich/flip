import { SUDOKU_LEVELS, type SudokuLevel } from './sudokuGenerator';

// Статистика «Судоку» по уровням (specs/009-sudoku/data-model.md, SudokuStats). Время — целые секунды: рекорд
// сравнивается по тому, что видно на экране.

export interface LevelStats {
  /** Все законченные игры: и с подсказками, и с показанным ответом (010 FR-009). */
  played: number;
  /** Решено без подсказок; лучшее и общее время — только этих игр. */
  solved: number;
  bestSeconds: number | null;
  totalSeconds: number;
}

export type SudokuStats = Record<SudokuLevel, LevelStats>;

/** Первое решение уровня, побитый рекорд или обычный результат. */
export type ResultKind = 'first' | 'record' | 'usual';

const NO_RESULTS: LevelStats = { played: 0, solved: 0, bestSeconds: null, totalSeconds: 0 };

const byLevel = (levelStats: (level: SudokuLevel) => LevelStats): SudokuStats =>
  Object.fromEntries(SUDOKU_LEVELS.map((level) => [level, levelStats(level)])) as SudokuStats;

export const emptyStats = (): SudokuStats => byLevel(() => NO_RESULTS);

export function resultKind(best: number | null, seconds: number): ResultKind {
  if (best === null) return 'first';
  return seconds < best ? 'record' : 'usual';
}

/** Решено без подсказок. */
export function addResult(stats: SudokuStats, level: SudokuLevel, seconds: number): SudokuStats {
  const { played, solved, bestSeconds, totalSeconds } = stats[level];
  return {
    ...stats,
    [level]: {
      played: played + 1,
      solved: solved + 1,
      bestSeconds: Math.min(bestSeconds ?? seconds, seconds),
      totalSeconds: totalSeconds + seconds,
    },
  };
}

/** Игра с подсказками или с показанным ответом: сыграна, но не решена. */
export const addPlayed = (stats: SudokuStats, level: SudokuLevel): SudokuStats => ({
  ...stats,
  [level]: { ...stats[level], played: stats[level].played + 1 },
});

export const totalPlayed = (stats: SudokuStats): number =>
  SUDOKU_LEVELS.reduce((total, level) => total + stats[level].played, 0);

export const averageSeconds = ({ solved, totalSeconds }: LevelStats): number | null =>
  solved === 0 ? null : Math.round(totalSeconds / solved);

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

function parseResults({ solved, bestSeconds, totalSeconds }: Record<string, unknown>): Omit<LevelStats, 'played'> {
  if (!isCount(solved) || !isCount(bestSeconds) || !isCount(totalSeconds)) return NO_RESULTS;
  return solved > 0 && bestSeconds * solved <= totalSeconds ? { solved, bestSeconds, totalSeconds } : NO_RESULTS;
}

function parseLevel(data: unknown): LevelStats {
  if (typeof data !== 'object' || data === null) return NO_RESULTS;
  const saved = data as Record<string, unknown>;
  const { solved, bestSeconds, totalSeconds } = parseResults(saved);
  // До фичи 010 сыгранные не считались: счёт продолжается с решённых.
  const played = isCount(saved.played) && saved.played >= solved ? saved.played : solved;
  return { played, solved, bestSeconds, totalSeconds };
}

/** Повреждённый уровень — без решений, остальные читаются (contracts/storage.md). */
export function parseStats(raw: string | null): SudokuStats {
  let data: unknown;
  try {
    data = JSON.parse(raw ?? '');
  } catch {
    return emptyStats();
  }
  const saved = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
  return byLevel((level) => parseLevel(saved[level]));
}
