import { describe, expect, it } from 'vitest';
import { CARD_SET_IDS } from '../domain/cardSets';
import { LANG_NAMES, strings } from './i18n';
import { en, ru } from './strings';

/** Все строки словаря; функции вызываются с примерами чисел и строк. */
function values(dict: object): string[] {
  return Object.values(dict).flatMap((v): string[] => {
    if (typeof v === 'string') return [v];
    if (typeof v === 'function') return [String(v(3, 5, 8))];
    return values(v as object);
  });
}

function keys(dict: object, prefix = ''): string[] {
  return Object.entries(dict).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('словари (Конституция V)', () => {
  it('у русского и английского одинаковые ключи', () => {
    expect(keys(en).sort()).toEqual(keys(ru).sort());
  });

  it.each([
    ['ru', ru],
    ['en', en],
  ] as const)('%s: нет пустых строк', (_lang, dict) => {
    for (const v of values(dict)) expect(v.trim()).not.toBe('');
  });

  it('есть названия всех наборов картинок', () => {
    for (const dict of [ru, en]) expect(Object.keys(dict.sets).sort()).toEqual([...CARD_SET_IDS].sort());
  });

  it('strings() выбирает словарь по языку', () => {
    expect(strings('ru')).toBe(ru);
    expect(strings('en')).toBe(en);
  });

  it('названия языков — на своём языке', () => {
    expect(LANG_NAMES).toEqual({ ru: 'Русский', en: 'English' });
  });
});

describe('русские числа', () => {
  it('склоняет «карточка» и «пара»', () => {
    expect(ru.levelBadge(1, 16)).toBe('Уровень 1 · 16 карточек');
    expect(ru.levelBadge(4, 30)).toBe('Уровень 4 · 30 карточек');
    expect(ru.winNext(42)).toBe('Дальше: 42 карточки');
    expect(ru.winNext(21)).toBe('Дальше: 21 карточка');
    expect(ru.winMoves(11)).toBe('Ходов: 11');
  });

  it('английские формы', () => {
    expect(en.levelBadge(1, 16)).toBe('Level 1 · 16 cards');
    expect(en.winMoves(1)).toBe('Moves: 1');
  });
});
