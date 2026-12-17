// Результаты одной игры при одних и тех же условиях: уровень «Карточек», настройки «Цветов» (фича 012).

export interface Results {
  count: number;
  best: number | null;
  total: number;
  /** Последний — первый. */
  last: readonly number[];
}

/** Какой результат лучше: ходов меньше, угаданных цветов больше. */
export type Better = 'less' | 'more';
/** Первый результат, побитый лучший или обычный. */
export type ResultKind = 'first' | 'record' | 'usual';

export const LAST_RESULTS = 5;
export const NO_RESULTS: Results = { count: 0, best: null, total: 0, last: [] };

export function resultKind(best: number | null, value: number, better: Better): ResultKind {
  if (best === null) return 'first';
  return (better === 'less' ? value < best : value > best) ? 'record' : 'usual';
}

export function addResult({ count, best, total, last }: Results, value: number, better: Better): Results {
  return {
    count: count + 1,
    best: resultKind(best, value, better) === 'usual' ? best : value,
    total: total + value,
    last: [value, ...last].slice(0, LAST_RESULTS),
  };
}

export const average = ({ count, total }: Results): number | null => (count === 0 ? null : total / count);

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0;

/** Повреждённое — без результатов (contracts/storage.md). */
export function parseResults(data: unknown): Results {
  if (typeof data !== 'object' || data === null) return NO_RESULTS;
  const { count, best, total, last } = data as Record<string, unknown>;
  if (!isCount(count) || !isCount(best) || !isCount(total) || !Array.isArray(last) || !last.every(isCount)) return NO_RESULTS;
  if (last.length < 1 || last.length > Math.min(count, LAST_RESULTS)) return NO_RESULTS;
  return { count, best, total, last };
}

/** Результаты по условиям игры; ключ — условия, например «pairs-3». */
export type ResultsBook = Readonly<Record<string, Results>>;

export const resultsOf = (book: ResultsBook, key: string): Results => book[key] ?? NO_RESULTS;

export const addToBook = (book: ResultsBook, key: string, value: number, better: Better): ResultsBook => ({
  ...book,
  [key]: addResult(resultsOf(book, key), value, better),
});

export function parseBook(raw: string | null): ResultsBook {
  try {
    return parseBookData(JSON.parse(raw ?? ''));
  } catch {
    return {};
  }
}

export function parseBookData(data: unknown): ResultsBook {
  if (typeof data !== 'object' || data === null) return {};
  const entries = Object.entries(data).map(([key, saved]) => [key, parseResults(saved)] as const);
  return Object.fromEntries(entries.filter(([, results]) => results !== NO_RESULTS));
}
