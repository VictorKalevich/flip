import type { Grid } from './levels';

export interface BoardLayout {
  cols: number;
  rows: number;
  cardW: number;
  cardH: number;
  gap: number;
}

/** Наибольшая ширина карточки, pt (docs/design/design.md «Раскладка поля»). */
export const CARD_MAX_W = 120;
/** Высота к ширине — пропорция 4:5. */
export const CARD_RATIO = 1.25;

export function gapForCards(count: number): number {
  if (count <= 20) return 12;
  if (count <= 30) return 10;
  return 8;
}

/** Раскладка поля в области width×height: наибольшие целые карточки, при которых поле видно целиком. */
export function boardLayout(grid: Grid, width: number, height: number): BoardLayout {
  const landscape = width > height;
  const cols = landscape ? grid.long : grid.short;
  const rows = landscape ? grid.short : grid.long;
  const gap = gapForCards(grid.short * grid.long);
  const maxW = (width - (cols - 1) * gap) / cols;
  const maxH = (height - (rows - 1) * gap) / rows;
  const fits = (w: number) => w <= CARD_MAX_W && w <= maxW && Math.floor(w * CARD_RATIO) <= maxH;

  let cardW = Math.max(0, Math.floor(Math.min(maxW, maxH / CARD_RATIO, CARD_MAX_W)));
  // Высота округляется вниз, поэтому карточка на 1 pt шире может ещё поместиться.
  while (fits(cardW + 1)) cardW++;
  return { cols, rows, cardW, cardH: Math.floor(cardW * CARD_RATIO), gap };
}
