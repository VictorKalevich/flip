import { describe, expect, it } from 'vitest';
import { GROUP_SIZE, LEVEL_GRIDS, MATCH_KINDS, gridForLevel, groupsForLevel, moveLimitForLevel } from './levels';

const names = (kind: 'pairs' | 'triples') => LEVEL_GRIDS[kind].map((g) => `${g.short}x${g.long}`);

describe('LEVEL_GRIDS', () => {
  it('таблицы уровней из спецификаций (001 FR-010, 012 FR-007)', () => {
    expect(names('pairs')).toEqual(['4x4', '4x5', '4x6', '5x6', '6x6', '6x7', '6x8']);
    expect(names('triples')).toEqual(['3x4', '3x5', '3x6', '4x6', '5x6', '6x6', '6x7', '6x8']);
  });

  describe.each(MATCH_KINDS)('%s', (kind) => {
    it('между соседними уровнями растёт ровно одна сторона на 1', () => {
      const grids = LEVEL_GRIDS[kind];
      for (let i = 1; i < grids.length; i++) {
        const a = grids[i - 1]!;
        const b = grids[i]!;
        expect(b.short - a.short + (b.long - a.long)).toBe(1);
        expect(b.short).toBeGreaterThanOrEqual(a.short);
        expect(b.long).toBeGreaterThanOrEqual(a.long);
      }
    });

    it('короткая сторона не больше длинной, карточки делятся на группы', () => {
      for (const g of LEVEL_GRIDS[kind]) {
        expect(g.short).toBeLessThanOrEqual(g.long);
        expect((g.short * g.long) % GROUP_SIZE[kind]).toBe(0);
      }
    });
  });
});

describe('gridForLevel', () => {
  it.each(MATCH_KINDS)('%s: уровни по таблице, дальше — самое большое поле', (kind) => {
    LEVEL_GRIDS[kind].forEach((g, i) => expect(gridForLevel(kind, i + 1)).toEqual(g));
    for (const level of [9, 250]) expect(gridForLevel(kind, level)).toEqual({ short: 6, long: 8 });
  });

  it('неверный номер — как уровень 1, дробный — вниз', () => {
    for (const level of [0, -3, Number.NaN]) expect(gridForLevel('pairs', level)).toEqual(LEVEL_GRIDS.pairs[0]);
    expect(gridForLevel('pairs', 2.7)).toEqual(LEVEL_GRIDS.pairs[1]);
  });
});

describe('groupsForLevel', () => {
  it('сколько пар или троек на поле', () => {
    const groups = (kind: 'pairs' | 'triples') => LEVEL_GRIDS[kind].map((_, i) => groupsForLevel(kind, i + 1));
    expect(groups('pairs')).toEqual([8, 10, 12, 15, 18, 21, 24]);
    expect(groups('triples')).toEqual([4, 5, 6, 8, 10, 12, 14, 16]);
  });
});

describe('moveLimitForLevel (012 FR-005)', () => {
  it('пока поле растёт, лимита нет', () => {
    for (let level = 1; level <= 7; level++) expect(moveLimitForLevel('pairs', level)).toBeNull();
    for (let level = 1; level <= 8; level++) expect(moveLimitForLevel('triples', level)).toBeNull();
  });

  it('пары: 96, на 4 меньше, до 48', () => {
    expect([8, 9, 10, 19, 20, 21, 100].map((level) => moveLimitForLevel('pairs', level))).toEqual([96, 92, 88, 52, 48, 48, 48]);
  });

  it('тройки: 144, на 6 меньше, до 60', () => {
    expect([9, 10, 22, 23, 24].map((level) => moveLimitForLevel('triples', level))).toEqual([144, 138, 66, 60, 60]);
  });
});
