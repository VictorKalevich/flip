import { type Rng, sample } from './rng';

// Правила режима «Цвета» (specs/002-color-memory/data-model.md, specs/005-color-options/plan.md).
// Время передаётся параметром `now` (мс).
// Нет изменений — возвращается тот же объект.

/** Дополнительные цвета обоих наборов: нужны, когда основных 12 не хватает (фича 006). */
const ADDED_COLOR_IDS = ['lime', 'maroon', 'olive', 'peach'] as const;
const MAIN_COLORS = 12;

/** Прежний набор в порядке показа; цвета — токены `--swatch-<id>` (docs/design/design.md). */
export const COLOR_IDS = [
  'red',
  'orange',
  'yellow',
  'green',
  'lightblue',
  'blue',
  'purple',
  'pink',
  'brown',
  'black',
  'white',
  'gray',
  ...ADDED_COLOR_IDS,
] as const;

/**
 * Уникальные цвета — их трудно спутать (фича 005); оттенки — токены `--swatch-unique-<id>`, попарную разницу
 * проверяет src/ui/theme.test.ts.
 */
export const UNIQUE_COLOR_IDS = [
  'red',
  'orange',
  'yellow',
  'green',
  'turquoise',
  'blue',
  'purple',
  'pink',
  'brown',
  'black',
  'white',
  'gray',
  ...ADDED_COLOR_IDS,
] as const;

export type ColorId = (typeof COLOR_IDS | typeof UNIQUE_COLOR_IDS)[number];

/** Сколько цветов запоминать — выбирается на экране режима (фича 006). */
export const COLOR_COUNT_OPTIONS = [6, 8, 10, 12, 14] as const;
export type ColorCount = (typeof COLOR_COUNT_OPTIONS)[number];
export const DEFAULT_COLOR_COUNT: ColorCount = 10;

export function isColorCount(value: unknown): value is ColorCount {
  return (COLOR_COUNT_OPTIONS as readonly unknown[]).includes(value);
}

/** Сколько в палитре цветов, которых не было в примере. */
export const EXTRA_COLORS = 2;

export const RECALL_MS = 60_000;

/** Время на запоминание, выбираемое на экране режима (фича 004): максимум 30 с. */
export const MEMORIZE_OPTIONS = [5, 10, 15, 20, 30] as const;
export type MemorizeSeconds = (typeof MEMORIZE_OPTIONS)[number];
export const DEFAULT_MEMORIZE_SECONDS: MemorizeSeconds = 15;
export const MEMORIZE_MS = DEFAULT_MEMORIZE_SECONDS * 1000;

export function isMemorizeSeconds(value: unknown): value is MemorizeSeconds {
  return (MEMORIZE_OPTIONS as readonly unknown[]).includes(value);
}

/** Настройки раунда с экрана режима. */
export interface RoundOptions {
  memorizeSeconds: MemorizeSeconds;
  colorCount: ColorCount;
  /** В палитре есть и цвета, которых не было в примере. */
  extraColors: boolean;
  /** Набор `UNIQUE_COLOR_IDS` вместо `COLOR_IDS`. */
  uniqueColors: boolean;
}

export type ColorPhase = 'memorize' | 'recall' | 'result';

export interface ColorRound {
  sample: readonly ColorId[];
  answer: readonly (ColorId | null)[];
  /** Выбранная ячейка расстановки или ни одной. */
  active: number | null;
  phase: ColorPhase;
  phaseStartedAt: number;
  memorizeMs: number;
  uniqueColors: boolean;
  /** Цвета для выбора — в порядке набора, чтобы не подсказывать порядок примера. */
  palette: readonly ColorId[];
}

export type Verdict = 'perfect' | 'great' | 'good' | 'try';

export function newRound(rng: Rng, now: number, options: Partial<RoundOptions> = {}): ColorRound {
  const { memorizeSeconds, colorCount, extraColors = true, uniqueColors = true } = options;
  const seconds = isMemorizeSeconds(memorizeSeconds) ? memorizeSeconds : DEFAULT_MEMORIZE_SECONDS;
  const count = isColorCount(colorCount) ? colorCount : DEFAULT_COLOR_COUNT;
  const set: readonly ColorId[] = uniqueColors ? UNIQUE_COLOR_IDS : COLOR_IDS;
  const colors = set.slice(0, Math.max(MAIN_COLORS, count + EXTRA_COLORS));
  const picked = sample(colors, count + EXTRA_COLORS, rng);
  const strip = picked.slice(0, count);
  const offered = extraColors ? picked : strip;
  return {
    sample: strip,
    answer: Array<ColorId | null>(count).fill(null),
    active: 0,
    phase: 'memorize',
    phaseStartedAt: now,
    memorizeMs: seconds * 1000,
    uniqueColors,
    palette: colors.filter((c) => offered.includes(c)),
  };
}

/** Переводит фазы по прошедшему времени — и через несколько сразу, если приложение было свёрнуто. */
export function tick(round: ColorRound, now: number): ColorRound {
  let r = round;
  if (r.phase === 'memorize' && now - r.phaseStartedAt >= r.memorizeMs) {
    r = { ...r, phase: 'recall', phaseStartedAt: r.phaseStartedAt + r.memorizeMs };
  }
  if (r.phase === 'recall' && now - r.phaseStartedAt >= RECALL_MS) {
    r = { ...r, phase: 'result', phaseStartedAt: r.phaseStartedAt + RECALL_MS, active: null };
  }
  return r;
}

export function timeLeft(round: ColorRound, now: number): number {
  const duration = round.phase === 'memorize' ? round.memorizeMs : round.phase === 'recall' ? RECALL_MS : 0;
  return Math.max(0, duration - (now - round.phaseStartedAt));
}

function nextEmpty(answer: readonly (ColorId | null)[], from: number): number | null {
  for (let k = 1; k <= answer.length; k++) {
    const i = (from + k) % answer.length;
    if (answer[i] === null) return i;
  }
  return null;
}

/** Переносит цвет из палитры в выбранную ячейку. */
export function placeColor(round: ColorRound, color: ColorId): ColorRound {
  const { active } = round;
  if (round.phase !== 'recall' || active === null) return round;
  if (!round.palette.includes(color) || round.answer.includes(color)) return round;
  const answer = [...round.answer];
  answer[active] = color;
  return { ...round, answer, active: nextEmpty(answer, active) };
}

/** Выбирает ячейку; цвет из заполненной возвращается в палитру. */
export function tapSlot(round: ColorRound, index: number): ColorRound {
  if (round.phase !== 'recall' || !Number.isInteger(index) || index < 0 || index >= round.answer.length) return round;
  if (round.answer[index] !== null) {
    return { ...round, answer: round.answer.map((c, i) => (i === index ? null : c)), active: index };
  }
  return index === round.active ? round : { ...round, active: index };
}

export function check(round: ColorRound): ColorRound {
  return round.phase === 'recall' ? { ...round, phase: 'result', active: null } : round;
}

export function scoreRound(round: ColorRound): { marks: boolean[]; correct: number } {
  const marks = round.sample.map((c, i) => round.answer[i] === c);
  return { marks, correct: marks.filter(Boolean).length };
}

export function verdict(correct: number, total: number): Verdict {
  if (correct >= total) return 'perfect';
  if (correct * 10 >= total * 7) return 'great';
  if (correct * 10 >= total * 4) return 'good';
  return 'try';
}
