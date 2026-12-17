import { describe, expect, it } from 'vitest';
import { CARD_MAX_W, CARD_RATIO, boardLayout, gapForCards } from './boardLayout';
import { LEVEL_GRIDS } from './levels';

const ALL_GRIDS = [...LEVEL_GRIDS.pairs, ...LEVEL_GRIDS.triples];

const fits = (l: ReturnType<typeof boardLayout>, w: number, h: number) =>
  l.cols * l.cardW + (l.cols - 1) * l.gap <= w && l.rows * l.cardH + (l.rows - 1) * l.gap <= h;

describe('boardLayout', () => {
  it('портрет: колонок — короткая сторона, альбом — длинная', () => {
    expect(boardLayout({ short: 4, long: 6 }, 360, 600)).toMatchObject({ cols: 4, rows: 6 });
    expect(boardLayout({ short: 4, long: 6 }, 800, 360)).toMatchObject({ cols: 6, rows: 4 });
    expect(boardLayout({ short: 4, long: 6 }, 500, 500)).toMatchObject({ cols: 4, rows: 6 });
  });

  it('промежуток: до 20 карточек — 12, до 30 — 10, больше — 8', () => {
    expect([16, 20, 24, 30, 36, 48].map(gapForCards)).toEqual([12, 12, 10, 10, 8, 8]);
    expect(boardLayout({ short: 6, long: 8 }, 343, 567).gap).toBe(8);
  });

  it('пропорция 4:5, ширина не больше максимума, целые пиксели', () => {
    const l = boardLayout({ short: 4, long: 4 }, 2000, 2000);
    expect(l.cardW).toBe(CARD_MAX_W);
    expect(l.cardH).toBe(Math.floor(CARD_MAX_W * CARD_RATIO));
    const s = boardLayout({ short: 5, long: 6 }, 343, 567);
    expect(Number.isInteger(s.cardW) && Number.isInteger(s.cardH)).toBe(true);
    expect(s.cardH).toBe(Math.floor(s.cardW * CARD_RATIO));
  });

  it('поле всегда помещается и карточка наибольшая из возможных', () => {
    for (const grid of ALL_GRIDS)
      for (let w = 200; w <= 1100; w += 37)
        for (let h = 200; h <= 1100; h += 41) {
          const l = boardLayout(grid, w, h);
          expect(fits(l, w, h)).toBe(true);
          if (l.cardW < CARD_MAX_W) {
            const bigger = { ...l, cardW: l.cardW + 1, cardH: Math.floor((l.cardW + 1) * CARD_RATIO) };
            expect(fits(bigger, w, h)).toBe(false);
          }
        }
  });

  it('SC-003: на 375×667 и 430×932 (установленное приложение) карточки ≥ 44 на всех уровнях', () => {
    // Область поля: ширина экрана − поля 2×16; высота − безопасные зоны, шапка 56 и отступы (design.md).
    for (const [w, h] of [
      [343, 567],
      [398, 759],
    ] as const)
      for (const grid of ALL_GRIDS) expect(boardLayout(grid, w, h).cardW).toBeGreaterThanOrEqual(44);
  });

  it('пустая или отрицательная область — нулевой размер, а не отрицательный', () => {
    expect(boardLayout({ short: 4, long: 4 }, 0, 0)).toMatchObject({ cardW: 0, cardH: 0 });
    expect(boardLayout({ short: 6, long: 8 }, -10, 20)).toMatchObject({ cardW: 0, cardH: 0 });
  });
});
