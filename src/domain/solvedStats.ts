import { type ResultsBook, addToBook, parseBookData, resultsOf } from './results';
import type { TaskLevel } from './taskGame';

// Сколько задач разобрано — по типам («Геометрия» — по темам) и сложности (specs/015-equations-more). Решил ли игрок сам,
// не спрашиваем: задача считается, когда показан её ответ.

export interface SolvedStats {
  /** Ключ — «тип-сложность». */
  counts: Readonly<Record<string, number>>;
  /** Секунды на задачу — только у решённых на время. */
  times: ResultsBook;
}

export const NO_STATS: SolvedStats = { counts: {}, times: {} };

const keyOf = (type: string, level: TaskLevel) => `${type}-${level}`;

export function addSolved(stats: SolvedStats, type: string, level: TaskLevel, seconds: number | null): SolvedStats {
  const key = keyOf(type, level);
  return {
    counts: { ...stats.counts, [key]: (stats.counts[key] ?? 0) + 1 },
    times: seconds === null ? stats.times : addToBook(stats.times, key, seconds, 'less'),
  };
}

export interface LevelSummary<T extends string> {
  total: number;
  best: number | null;
  average: number | null;
  /** Типы, в которых задачи уже были. */
  types: ReadonlyArray<{ type: T; count: number }>;
}

export function levelSummary<T extends string>({ counts, times }: SolvedStats, all: readonly T[], level: TaskLevel): LevelSummary<T> {
  const types = all.map((type) => ({ type, count: counts[keyOf(type, level)] ?? 0 })).filter(({ count }) => count > 0);
  const timed = all.map((type) => resultsOf(times, keyOf(type, level))).filter(({ count }) => count > 0);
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
export function parseSolvedStats(raw: string | null): SolvedStats {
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
