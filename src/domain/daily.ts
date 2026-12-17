import { CARD_SET_IDS, type CardSetId } from './cardSets';
import { type CardsField, parseFieldData, serializeField } from './cardsField';
import type { MatchKind } from './levels';
import { type Rng, mulberry32, pick } from './rng';
import type { SudokuGame } from './sudokuGame';
import { SUDOKU_LEVELS, type SudokuLevel } from './sudokuGenerator';
import { parseGame, serializeGame } from './sudokuSaves';

// Задание дня (specs/016-daily-task/plan.md). День — строка «ГГГГ-ММ-ДД» по часам телефона.

export type DailyTask =
  | { game: 'sudoku'; level: SudokuLevel }
  | { game: 'cards'; kind: MatchKind; level: number; cardSet: CardSetId }
  | { game: 'colors' }
  | { game: 'equations' };

const DAY_MS = 24 * 60 * 60 * 1000;
const twoDigits = (n: number) => String(n).padStart(2, '0');

export const localDate = (date: Date): string =>
  `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;

const utc = (day: string): Date => new Date(`${day}T00:00:00Z`);

export const previousDay = (day: string): string => new Date(utc(day).getTime() - DAY_MS).toISOString().slice(0, 10);

/** Зерно — из даты (FNV-1a): в один день случайность одна и та же. */
export function dailyRng(day: string): Rng {
  let hash = 0x811c9dc5;
  for (const char of day) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  return mulberry32(hash);
}

/** По дням недели с воскресенья. */
const WEEK: ReadonlyArray<(rng: Rng) => DailyTask> = [
  (rng) => ({ game: 'cards', kind: 'triples', level: 5, cardSet: pick(CARD_SET_IDS, rng) }),
  (rng) => ({ game: 'cards', kind: 'pairs', level: 5, cardSet: pick(CARD_SET_IDS, rng) }),
  () => ({ game: 'sudoku', level: 'easy' }),
  () => ({ game: 'colors' }),
  () => ({ game: 'sudoku', level: 'medium' }),
  () => ({ game: 'equations' }),
  () => ({ game: 'sudoku', level: 'hard' }),
];

export const dailyTask = (day: string): DailyTask => WEEK[utc(day).getUTCDay()]!(dailyRng(day));

export interface DailyLog {
  /** Последний выполненный день. */
  last: string | null;
  /** Дней подряд к нему и больше всего подряд. */
  streak: number;
  best: number;
}

export const NO_DAYS: DailyLog = { last: null, streak: 0, best: 0 };

export function completeDay(log: DailyLog, day: string): DailyLog {
  if (log.last !== null && day <= log.last) return log;
  const streak = log.last === previousDay(day) ? log.streak + 1 : 1;
  return { last: day, streak, best: Math.max(log.best, streak) };
}

/** Сколько дней подряд на сегодня: выполненное вчера ещё держит счёт. */
export const streakOn = ({ last, streak }: DailyLog, today: string): number =>
  last === today || last === previousDay(today) ? streak : 0;

/** Начатое задание; у «Уравнений» — сколько задач разобрано. */
export interface DailyStart {
  day: string;
  sudoku?: SudokuGame;
  cards?: CardsField;
  solved?: number;
}

export interface DailyState {
  log: DailyLog;
  start: DailyStart | null;
}

export function serializeDaily({ log, start }: DailyState) {
  if (!start) return { log, start };
  const { day, sudoku, cards, solved } = start;
  return {
    log,
    start: {
      day,
      sudoku: sudoku && { level: sudoku.level, ...serializeGame(sudoku) },
      cards: cards && serializeField(cards),
      solved,
    },
  };
}

const isRecord = (data: unknown): data is Record<string, unknown> => typeof data === 'object' && data !== null;
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 1;

function isDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  const date = utc(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function parseLog(data: unknown): DailyLog {
  if (!isRecord(data)) return NO_DAYS;
  const { last, streak, best } = data;
  return isDay(last) && isCount(streak) && isCount(best) && streak <= best ? { last, streak, best } : NO_DAYS;
}

function parseStart(data: unknown): DailyStart | null {
  if (!isRecord(data) || !isDay(data.day)) return null;
  const { day, sudoku, cards, solved } = data;
  if (isRecord(sudoku)) {
    const level = SUDOKU_LEVELS.find((l) => l === sudoku.level);
    const game = level && parseGame(level, sudoku);
    return game ? { day, sudoku: game } : null;
  }
  const field = parseFieldData(cards);
  if (field) return { day, cards: field };
  return isCount(solved) ? { day, solved } : null;
}

/** Повреждённая часть — как будто её не было (contracts/storage.md). */
export function parseDaily(raw: string | null): DailyState {
  let data: unknown;
  try {
    data = JSON.parse(raw ?? '');
  } catch {
    data = null;
  }
  return isRecord(data) ? { log: parseLog(data.log), start: parseStart(data.start) } : { log: NO_DAYS, start: null };
}
