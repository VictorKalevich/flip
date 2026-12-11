import { type Rng, sample } from './rng';

// Правила режима «Цвета» (specs/002-color-memory/data-model.md). Время передаётся параметром `now` (мс).
// Нет изменений — возвращается тот же объект.

/** Палитра в порядке показа; цвета — токены `--swatch-<id>` (docs/design/design.md). */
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
] as const;
export type ColorId = (typeof COLOR_IDS)[number];

export const STRIP_LENGTH = 10;
export const RECALL_MS = 60_000;

/** Время на запоминание, выбираемое на экране режима (фича 004): максимум 30 с. */
export const MEMORIZE_OPTIONS = [5, 10, 15, 20, 30] as const;
export type MemorizeSeconds = (typeof MEMORIZE_OPTIONS)[number];
export const DEFAULT_MEMORIZE_SECONDS: MemorizeSeconds = 10;
export const MEMORIZE_MS = DEFAULT_MEMORIZE_SECONDS * 1000;

export function isMemorizeSeconds(value: unknown): value is MemorizeSeconds {
  return (MEMORIZE_OPTIONS as readonly unknown[]).includes(value);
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
}

export type Verdict = 'perfect' | 'great' | 'good' | 'try';

export function newRound(rng: Rng, now: number, memorizeSeconds: MemorizeSeconds = DEFAULT_MEMORIZE_SECONDS): ColorRound {
  const seconds = isMemorizeSeconds(memorizeSeconds) ? memorizeSeconds : DEFAULT_MEMORIZE_SECONDS;
  return {
    sample: sample(COLOR_IDS, STRIP_LENGTH, rng),
    answer: Array<ColorId | null>(STRIP_LENGTH).fill(null),
    active: 0,
    phase: 'memorize',
    phaseStartedAt: now,
    memorizeMs: seconds * 1000,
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

export function placeColor(round: ColorRound, color: ColorId): ColorRound {
  const { active } = round;
  if (round.phase !== 'recall' || active === null) return round;
  const answer = round.answer.map((c) => (c === color ? null : c));
  answer[active] = color;
  return { ...round, answer, active: nextEmpty(answer, active) };
}

export function tapSlot(round: ColorRound, index: number): ColorRound {
  if (round.phase !== 'recall' || !Number.isInteger(index) || index < 0 || index >= round.answer.length) return round;
  if (index !== round.active) return { ...round, active: index };
  if (round.answer[index] === null) return round;
  return { ...round, answer: round.answer.map((c, i) => (i === index ? null : c)) };
}

export function check(round: ColorRound): ColorRound {
  return round.phase === 'recall' ? { ...round, phase: 'result', active: null } : round;
}

export function scoreRound(round: ColorRound): { marks: boolean[]; correct: number } {
  const marks = round.sample.map((c, i) => round.answer[i] === c);
  return { marks, correct: marks.filter(Boolean).length };
}

export function verdict(correct: number): Verdict {
  if (correct >= STRIP_LENGTH) return 'perfect';
  if (correct >= 7) return 'great';
  if (correct >= 4) return 'good';
  return 'try';
}
