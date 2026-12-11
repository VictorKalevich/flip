import { describe, expect, it } from 'vitest';
import { LEVEL_GRIDS, MAX_LEVEL_GRID, gridForLevel, pairsForGrid } from './levels';

describe('LEVEL_GRIDS', () => {
  it('таблица уровней из спецификации (FR-010)', () => {
    expect(LEVEL_GRIDS.map((g) => `${g.short}x${g.long}`)).toEqual(['4x4', '4x5', '4x6', '5x6', '6x6', '6x7', '6x8']);
    expect(MAX_LEVEL_GRID).toEqual({ short: 6, long: 8 });
  });

  it('между соседними уровнями растёт ровно одна сторона на 1', () => {
    for (let i = 1; i < LEVEL_GRIDS.length; i++) {
      const a = LEVEL_GRIDS[i - 1]!;
      const b = LEVEL_GRIDS[i]!;
      expect(b.short - a.short + (b.long - a.long)).toBe(1);
      expect(b.short).toBeGreaterThanOrEqual(a.short);
      expect(b.long).toBeGreaterThanOrEqual(a.long);
    }
  });

  it('короткая сторона не больше длинной, карточек чётное число', () => {
    for (const g of LEVEL_GRIDS) {
      expect(g.short).toBeLessThanOrEqual(g.long);
      expect((g.short * g.long) % 2).toBe(0);
    }
  });
});

describe('gridForLevel', () => {
  it('уровни 1–7 по таблице', () => {
    LEVEL_GRIDS.forEach((g, i) => expect(gridForLevel(i + 1)).toEqual(g));
  });

  it('после 7 — максимальное поле', () => {
    expect(gridForLevel(8)).toEqual(MAX_LEVEL_GRID);
    expect(gridForLevel(250)).toEqual(MAX_LEVEL_GRID);
  });

  it('неверный номер — как уровень 1, дробный — вниз', () => {
    expect(gridForLevel(0)).toEqual(LEVEL_GRIDS[0]);
    expect(gridForLevel(-3)).toEqual(LEVEL_GRIDS[0]);
    expect(gridForLevel(Number.NaN)).toEqual(LEVEL_GRIDS[0]);
    expect(gridForLevel(2.7)).toEqual(LEVEL_GRIDS[1]);
  });
});

describe('pairsForGrid', () => {
  it('половина карточек', () => {
    expect(LEVEL_GRIDS.map(pairsForGrid)).toEqual([8, 10, 12, 15, 18, 21, 24]);
  });
});
