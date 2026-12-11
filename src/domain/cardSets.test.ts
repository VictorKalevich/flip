import { describe, expect, it } from 'vitest';
import { CARD_SETS, CARD_SET_IDS, cardSetById, isCardSetId } from './cardSets';
import { MAX_LEVEL_GRID, pairsForGrid } from './levels';

describe('CARD_SETS', () => {
  it('пять наборов в порядке показа (FR-018)', () => {
    expect(CARD_SETS.map((s) => s.id)).toEqual(['animals', 'food', 'transport', 'nature', 'play']);
    expect(CARD_SET_IDS).toEqual(CARD_SETS.map((s) => s.id));
  });

  it.each(CARD_SETS.map((s) => [s.id, s] as const))('%s: ≥ 24 разных картинок, хватает на самое большое поле', (_id, set) => {
    expect(set.images.length).toBeGreaterThanOrEqual(24);
    expect(set.images.length).toBeGreaterThanOrEqual(pairsForGrid(MAX_LEVEL_GRID));
    expect(new Set(set.images).size).toBe(set.images.length);
    for (const img of set.images) expect(img.trim()).not.toBe('');
  });

  it.each(CARD_SETS.map((s) => [s.id, s] as const))('%s: три картинки превью — из набора', (_id, set) => {
    expect(set.preview).toHaveLength(3);
    for (const p of set.preview) expect(set.images).toContain(p);
  });
});

describe('cardSetById / isCardSetId', () => {
  it('находит набор по идентификатору', () => {
    for (const s of CARD_SETS) expect(cardSetById(s.id)).toBe(s);
  });

  it('проверяет идентификатор', () => {
    expect(isCardSetId('food')).toBe(true);
    expect(isCardSetId('cats')).toBe(false);
    expect(isCardSetId(3)).toBe(false);
    expect(isCardSetId(undefined)).toBe(false);
  });
});
