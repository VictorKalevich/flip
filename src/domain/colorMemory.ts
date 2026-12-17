import { type Rng, sample, shuffle } from './rng';

// Правила режима «Цвета» (specs/002-color-memory/data-model.md, specs/005-color-options, specs/013-colors-more).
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

/** Время на расстановку, с; 0 — любое (фича 013). */
export const RECALL_OPTIONS = [30, 60, 120, 0] as const;
export type RecallSeconds = (typeof RECALL_OPTIONS)[number];
export const DEFAULT_RECALL_SECONDS: RecallSeconds = 60;
export const RECALL_MS = DEFAULT_RECALL_SECONDS * 1000;

export function isRecallSeconds(value: unknown): value is RecallSeconds {
  return (RECALL_OPTIONS as readonly unknown[]).includes(value);
}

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
  recallSeconds: RecallSeconds;
  /** Расставлять с последнего цвета примера. */
  reverseColors: boolean;
  /** В примере есть одинаковые цвета. */
  repeatColors: boolean;
}

/** Результаты хранятся отдельно для каждого сочетания настроек (contracts/storage.md). */
export function roundKey(options: RoundOptions): string {
  const { colorCount, memorizeSeconds, recallSeconds, extraColors, uniqueColors, reverseColors, repeatColors } = options;
  const flags = { extra: extraColors, unique: uniqueColors, reverse: reverseColors, repeat: repeatColors };
  const on = Object.entries(flags).flatMap(([name, value]) => (value ? [name] : []));
  return [colorCount, memorizeSeconds, recallSeconds, ...on].join('-');
}

/** Автоматическая сложность: всё верно — цветов больше, меньше половины — меньше (013 FR-004). */
export function nextColorCount(count: ColorCount, correct: number): ColorCount {
  const step = correct === count ? 1 : correct * 2 < count ? -1 : 0;
  return COLOR_COUNT_OPTIONS[COLOR_COUNT_OPTIONS.indexOf(count) + step] ?? count;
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
  /** null — любое время. */
  recallMs: number | null;
  reverse: boolean;
  /** Цвета повторяются: поставленный остаётся в палитре. */
  repeats: boolean;
  /** Повтор уже виденной полоски: не засчитывается. */
  practice: boolean;
  uniqueColors: boolean;
  /** Цвета для выбора — в порядке набора, чтобы не подсказывать порядок примера. */
  palette: readonly ColorId[];
}

export type Verdict = 'perfect' | 'great' | 'good' | 'try';

/** Полоска из count цветов: часть из них дважды, одинаковые — не рядом. */
function withRepeats(colors: readonly ColorId[], count: number, rng: Rng): ColorId[] {
  const all = [...colors, ...sample(colors, count - colors.length, rng)];
  let strip: ColorId[];
  do strip = shuffle(all, rng);
  while (strip.some((c, i) => c === strip[i + 1]));
  return strip;
}

export function newRound(rng: Rng, now: number, options: Partial<RoundOptions> = {}): ColorRound {
  const { memorizeSeconds, colorCount, recallSeconds } = options;
  const { extraColors = true, uniqueColors = true, reverseColors = false, repeatColors = false } = options;
  const seconds = isMemorizeSeconds(memorizeSeconds) ? memorizeSeconds : DEFAULT_MEMORIZE_SECONDS;
  const recall = isRecallSeconds(recallSeconds) ? recallSeconds : DEFAULT_RECALL_SECONDS;
  const count = isColorCount(colorCount) ? colorCount : DEFAULT_COLOR_COUNT;
  const different = repeatColors ? Math.ceil((count * 2) / 3) : count;
  const set: readonly ColorId[] = uniqueColors ? UNIQUE_COLOR_IDS : COLOR_IDS;
  const colors = set.slice(0, Math.max(MAIN_COLORS, different + EXTRA_COLORS));
  const picked = sample(colors, different + EXTRA_COLORS, rng);
  const own = picked.slice(0, different);
  const offered = extraColors ? picked : own;
  return {
    sample: repeatColors ? withRepeats(own, count, rng) : own,
    answer: Array<ColorId | null>(count).fill(null),
    active: 0,
    phase: 'memorize',
    phaseStartedAt: now,
    memorizeMs: seconds * 1000,
    recallMs: recall === 0 ? null : recall * 1000,
    reverse: reverseColors,
    repeats: repeatColors,
    practice: false,
    uniqueColors,
    palette: colors.filter((c) => offered.includes(c)),
  };
}

/** Та же полоска ещё раз, с показа. */
export function repeatRound(round: ColorRound, now: number): ColorRound {
  return { ...round, answer: round.answer.map(() => null), active: 0, phase: 'memorize', phaseStartedAt: now, practice: true };
}

/** Что должно стоять в ячейках. */
export const target = ({ sample: strip, reverse }: ColorRound): readonly ColorId[] => (reverse ? [...strip].reverse() : strip);

/** «Готово»: запомнил раньше времени. */
export function finishMemorize(round: ColorRound, now: number): ColorRound {
  return round.phase === 'memorize' ? { ...round, phase: 'recall', phaseStartedAt: now } : round;
}

/** Переводит фазы по прошедшему времени — и через несколько сразу, если приложение было свёрнуто. */
export function tick(round: ColorRound, now: number): ColorRound {
  let r = round;
  if (r.phase === 'memorize' && now - r.phaseStartedAt >= r.memorizeMs) {
    r = { ...r, phase: 'recall', phaseStartedAt: r.phaseStartedAt + r.memorizeMs };
  }
  if (r.phase === 'recall' && r.recallMs !== null && now - r.phaseStartedAt >= r.recallMs) {
    r = { ...r, phase: 'result', phaseStartedAt: r.phaseStartedAt + r.recallMs, active: null };
  }
  return r;
}

/** Сколько длится фаза, мс; null — сколько угодно. */
export const phaseMs = ({ phase, memorizeMs, recallMs }: ColorRound): number | null =>
  phase === 'memorize' ? memorizeMs : phase === 'recall' ? recallMs : 0;

export function timeLeft(round: ColorRound, now: number): number | null {
  const duration = phaseMs(round);
  return duration === null ? null : Math.max(0, duration - (now - round.phaseStartedAt));
}

function nextEmpty(answer: readonly (ColorId | null)[], from: number): number | null {
  for (let k = 1; k <= answer.length; k++) {
    const i = (from + k) % answer.length;
    if (answer[i] === null) return i;
  }
  return null;
}

/** Цвет уже в полоске, второй раз его не поставить. */
export const isUsed = ({ answer, repeats }: ColorRound, color: ColorId): boolean => !repeats && answer.includes(color);

/** Переносит цвет из палитры в выбранную ячейку. */
export function placeColor(round: ColorRound, color: ColorId): ColorRound {
  const { active } = round;
  if (round.phase !== 'recall' || active === null) return round;
  if (!round.palette.includes(color) || isUsed(round, color)) return round;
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
  const marks = target(round).map((c, i) => round.answer[i] === c);
  return { marks, correct: marks.filter(Boolean).length };
}

export function verdict(correct: number, total: number): Verdict {
  if (correct >= total) return 'perfect';
  if (correct * 10 >= total * 7) return 'great';
  if (correct * 10 >= total * 4) return 'good';
  return 'try';
}
