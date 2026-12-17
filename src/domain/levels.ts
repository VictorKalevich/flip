import type { GroupSize } from './memoryGame';

/** Размер поля: короткая и длинная сторона в карточках. */
export interface Grid {
  short: number;
  long: number;
}

/** Сколько одинаковых карточек искать (фича 012). */
export const MATCH_KINDS = ['pairs', 'triples'] as const;
export type MatchKind = (typeof MATCH_KINDS)[number];

export const GROUP_SIZE: Record<MatchKind, GroupSize> = { pairs: 2, triples: 3 };

/** Поля уровней (001 FR-010, 012 FR-007): на каждом уровне растёт одна сторона; 6×8 — предел, при котором на iPhone SE
 *  карточка остаётся ≥ 44 pt (boardLayout.test.ts). */
export const LEVEL_GRIDS: Record<MatchKind, readonly Grid[]> = {
  pairs: [
    { short: 4, long: 4 },
    { short: 4, long: 5 },
    { short: 4, long: 6 },
    { short: 5, long: 6 },
    { short: 6, long: 6 },
    { short: 6, long: 7 },
    { short: 6, long: 8 },
  ],
  triples: [
    { short: 3, long: 4 },
    { short: 3, long: 5 },
    { short: 3, long: 6 },
    { short: 4, long: 6 },
    { short: 5, long: 6 },
    { short: 6, long: 6 },
    { short: 6, long: 7 },
    { short: 6, long: 8 },
  ],
};

/** Лимит ходов после самого большого поля; числа — из симуляции (specs/012-cards-more/plan.md). */
const MOVE_LIMITS: Record<MatchKind, { first: number; step: number; least: number }> = {
  pairs: { first: 96, step: 4, least: 48 },
  triples: { first: 144, step: 6, least: 60 },
};

export function gridForLevel(kind: MatchKind, level: number): Grid {
  const grids = LEVEL_GRIDS[kind];
  const n = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  return grids[Math.min(n, grids.length) - 1]!;
}

/** Сколько пар или троек на поле уровня. */
export function groupsForLevel(kind: MatchKind, level: number): number {
  const { short, long } = gridForLevel(kind, level);
  return (short * long) / GROUP_SIZE[kind];
}

export function moveLimitForLevel(kind: MatchKind, level: number): number | null {
  const beyond = level - LEVEL_GRIDS[kind].length;
  if (beyond < 1) return null;
  const { first, step, least } = MOVE_LIMITS[kind];
  return Math.max(first - step * (beyond - 1), least);
}
