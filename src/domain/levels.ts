/** Размер поля: короткая и длинная сторона в карточках. */
export interface Grid {
  short: number;
  long: number;
}

/** Поля уровней 1–7 (FR-010): на каждом уровне растёт одна сторона; 6×8 — предел, при котором на iPhone SE
 *  карточка остаётся ≥ 44 pt (boardLayout.test.ts). */
export const LEVEL_GRIDS: readonly Grid[] = [
  { short: 4, long: 4 },
  { short: 4, long: 5 },
  { short: 4, long: 6 },
  { short: 5, long: 6 },
  { short: 6, long: 6 },
  { short: 6, long: 7 },
  { short: 6, long: 8 },
];

export const MAX_LEVEL_GRID: Grid = LEVEL_GRIDS[LEVEL_GRIDS.length - 1]!;

export function gridForLevel(level: number): Grid {
  const n = Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1;
  return LEVEL_GRIDS[Math.min(n, LEVEL_GRIDS.length) - 1]!;
}

export function pairsForGrid(grid: Grid): number {
  return (grid.short * grid.long) / 2;
}
