import { describe, expect, it } from 'vitest';
import { CARD_SETS, CARD_SET_IDS, cardSetById, imagesOf, isCardSetId } from './cardSets';
import { LEVEL_GRIDS, MATCH_KINDS, groupsForLevel } from './levels';

const CASES = CARD_SETS.flatMap((set) => (['ru', 'en'] as const).map((lang) => [set.id, lang, imagesOf(set.id, lang)] as const));

describe('CARD_SETS', () => {
  it('наборы в порядке показа (001 FR-018, 012 FR-008)', () => {
    expect(CARD_SETS.map((s) => s.id)).toEqual([
      'animals',
      'food',
      'transport',
      'nature',
      'play',
      'mixed',
      'flags',
      'letters',
      'numbers',
      'smileys',
      'clocks',
    ]);
    expect(CARD_SET_IDS).toEqual(CARD_SETS.map((s) => s.id));
  });

  it.each(CASES)('%s, %s: разные картинки, хватает на самое большое поле', (_id, _lang, { images }) => {
    for (const kind of MATCH_KINDS)
      expect(images.length).toBeGreaterThanOrEqual(groupsForLevel(kind, LEVEL_GRIDS[kind].length));
    expect(new Set(images).size).toBe(images.length);
    for (const img of images) expect(img.trim()).not.toBe('');
  });

  it.each(CASES)('%s, %s: три картинки превью — из набора', (_id, _lang, { images, preview }) => {
    expect(preview).toHaveLength(3);
    for (const p of preview) expect(images).toContain(p);
  });

  it('буквы — по языку, в алфавитах поровну: номер картинки годится обоим (012 US5, сценарий 4)', () => {
    const [ru, en] = [imagesOf('letters', 'ru').images, imagesOf('letters', 'en').images];
    expect(ru).toHaveLength(en.length);
    expect(ru.every((c) => /^[А-Я]$/.test(c))).toBe(true);
    expect(en.every((c) => /^[A-Z]$/.test(c))).toBe(true);
    expect(imagesOf('animals', 'ru')).toEqual(imagesOf('animals', 'en'));
  });

  it('«Всё подряд» — картинки всех пяти тематических наборов', () => {
    const { images } = imagesOf('mixed', 'ru');
    for (const id of ['animals', 'food', 'transport', 'nature', 'play'] as const)
      for (const img of imagesOf(id, 'ru').images) expect(images).toContain(img);
  });
});

describe('cardSetById / isCardSetId', () => {
  it('находит набор по идентификатору', () => {
    for (const s of CARD_SETS) expect(cardSetById(s.id)).toBe(s);
  });

  it('проверяет идентификатор', () => {
    expect(isCardSetId('food')).toBe(true);
    expect(isCardSetId('clocks')).toBe(true);
    expect(isCardSetId('cats')).toBe(false);
    expect(isCardSetId(3)).toBe(false);
    expect(isCardSetId(undefined)).toBe(false);
  });
});
