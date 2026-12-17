import { EQUATION_TYPES, type EquationLevel, type EquationType } from './equations';
import { type ResultsBook, addToBook, parseBookData, resultsOf } from './results';

// Сколько задач «Уравнений» разобрано — по типам и сложности (specs/015-equations-more). Решил ли игрок сам, не
// спрашиваем: задача считается, когда показан её ответ.

export interface EquationStats {
  /** Ключ — «тип-сложность». */
  counts: Readonly<Record<string, number>>;
  /** Секунды на задачу — только у решённых на время. */
  times: ResultsBook;
}

export const NO_STATS: EquationStats = { counts: {}, times: {} };

const keyOf = (type: EquationType, level: EquationLevel) => `${type}-${level}`;

export function addSolved(stats: EquationStats, type: EquationType, level: EquationLevel, seconds: number | null): EquationStats {
  const key = keyOf(type, level);
  return {
    counts: { ...stats.counts, [key]: (stats.counts[key] ?? 0) + 1 },
    times: seconds === null ? stats.times : addToBook(stats.times, key, seconds, 'less'),
  };
}

export interface LevelSummary {
  total: number;
  best: number | null;
  average: number | null;
  /** Типы, в которых задачи уже были. */
  types: ReadonlyArray<{ type: EquationType; count: number }>;
}

export function levelSummary({ counts, times }: EquationStats, level: EquationLevel): LevelSummary {
  const types = EQUATION_TYPES.map((type) => ({ type, count: counts[keyOf(type, level)] ?? 0 })).filter(({ count }) => count > 0);
  const timed = EQUATION_TYPES.map((type) => resultsOf(times, keyOf(type, level))).filter(({ count }) => count > 0);
  const solved = timed.reduce((n, { count }) => n + count, 0);
  return {
    total: types.reduce((n, { count }) => n + count, 0),
    best: solved === 0 ? null : Math.min(...timed.map(({ best }) => best!)),
    average: solved === 0 ? null : timed.reduce((n, { total }) => n + total, 0) / solved,
    types,
  };
}

const isRecord = (data: unknown): data is Record<string, unknown> =>
  typeof data === 'object' && data !== null && !Array.isArray(data);

/** Повреждённая запись пропускается (contracts/storage.md). */
export function parseEquationStats(raw: string | null): EquationStats {
  let data: unknown;
  try {
    data = JSON.parse(raw ?? '');
  } catch {
    return NO_STATS;
  }
  if (!isRecord(data) || !isRecord(data.counts)) return NO_STATS;
  const counts = Object.entries(data.counts).filter((entry): entry is [string, number] => Number.isInteger(entry[1]) && (entry[1] as number) > 0);
  return { counts: Object.fromEntries(counts), times: parseBookData(data.times) };
}
