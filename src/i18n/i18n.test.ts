import { describe, expect, it } from 'vitest';
import { CARD_SET_IDS } from '../domain/cardSets';
import { EQUATION_LEVELS, EQUATION_TYPES, answerTokens } from '../domain/equations';
import { type Expr, X, Y, abs, log, num, plus, plusTimes, pow, ratio, root, times, tokens } from '../domain/mathExpr';
import { SUDOKU_LEVELS } from '../domain/sudokuGenerator';
import { LANG_NAMES, strings } from './i18n';
import { spokenMath } from './spokenMath';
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

  it('есть названия всех типов и уровней уравнений', () => {
    for (const dict of [ru, en]) {
      expect(Object.keys(dict.equationTypeNames)).toEqual([...EQUATION_TYPES]);
      expect(Object.keys(dict.equationLevels)).toEqual([...EQUATION_LEVELS]);
    }
  });

  it('есть названия и пояснения всех уровней судоку', () => {
    for (const dict of [ru, en]) {
      expect(Object.keys(dict.sudokuLevels)).toEqual([...SUDOKU_LEVELS]);
      expect(Object.keys(dict.sudokuLevelTexts)).toEqual([...SUDOKU_LEVELS]);
    }
  });

  it('strings() выбирает словарь по языку', () => {
    expect(strings('ru')).toBe(ru);
    expect(strings('en')).toBe(en);
  });

  it('названия языков — на своём языке', () => {
    expect(LANG_NAMES).toEqual({ ru: 'Русский', en: 'English' });
  });
});

describe('формулы словами для VoiceOver (007 FR-010)', () => {
  it.each<[Expr, string, string]>([
    [plus(times(3, X), -5), '3 икс минус 5', '3 x minus 5'],
    [num(-5), 'минус 5', 'minus 5'],
    [times(2, plus(X, 1)), '2 открыть скобку икс плюс 1 закрыть скобку', '2 open parenthesis x plus 1 close parenthesis'],
    [pow(X, num(2)), 'икс в квадрате', 'x squared'],
    [pow(X, num(3)), 'икс в кубе', 'x cubed'],
    [pow(num(2), X), '2 в степени икс', '2 to the power of x'],
    [pow(X, ratio(num(3), num(2))), 'икс в степени 3 делить на 2', 'x to the power of 3 over 2'],
    [
      pow(num(2), plus(X, 1)),
      '2 в степени открыть скобку икс плюс 1 закрыть скобку',
      '2 to the power of open parenthesis x plus 1 close parenthesis',
    ],
    [times(5, pow(num(2), X)), '5 умножить на 2 в степени икс', '5 times 2 to the power of x'],
    [log(num(2), X), 'логарифм по основанию 2 от икс', 'log base 2 of x'],
    [plusTimes(X, 2, Y), 'икс плюс 2 игрек', 'x plus 2 y'],
    [abs(X), 'модуль от икс', 'absolute value of x'],
    [
      abs(plus(X, -3)),
      'модуль от открыть скобку икс минус 3 закрыть скобку',
      'absolute value of open parenthesis x minus 3 close parenthesis',
    ],
    [root(2, X), 'корень из икс', 'square root of x'],
    [
      root(3, plus(X, 7)),
      'кубический корень из открыть скобку икс плюс 7 закрыть скобку',
      'cube root of open parenthesis x plus 7 close parenthesis',
    ],
  ])('%j', (expr, russian, english) => {
    expect(spokenMath(tokens(expr), ru)).toBe(russian);
    expect(spokenMath(tokens(expr), en)).toBe(english);
  });

  it('ответ', () => {
    const spoken = (roots: Array<[number, number]>) =>
      answerTokens(roots.map(([n, d]) => ({ n, d }))).map((t) => spokenMath(t, ru));
    expect(spoken([[5, 1]])).toEqual(['икс равно 5']);
    expect(spoken([[-7, 1], [7, 1]])).toEqual(['икс равно плюс-минус 7']);
    expect(spoken([[-1, 2], [3, 1]])).toEqual(['икс 1 равно минус 1 делить на 2', 'икс 2 равно 3']);
  });
});

describe('русские числа', () => {
  it('склоняет «карточка» и «пара»', () => {
    expect([16, 42, 21].map(ru.cardsCount)).toEqual(['16 карточек', '42 карточки', '21 карточка']);
    expect(ru.levelBadge(1, ru.cardsCount(16))).toBe('Уровень 1 · 16 карточек');
    expect(ru.winNext(ru.cardsCount(30))).toBe('Дальше: 30 карточек');
    expect([96, 92, 81, 111].map(ru.movesAtMost)).toEqual(['до 96 ходов', 'до 92 ходов', 'до 81 хода', 'до 111 ходов']);
    expect(ru.winMoves(11)).toBe('Ходов: 11');
    expect([13, 10.5, 7.25].map(ru.decimal)).toEqual(['13', '10,5', '7,3']);
  });

  it('английские формы', () => {
    expect(en.levelBadge(1, en.cardsCount(16))).toBe('Level 1 · 16 cards');
    expect(en.movesAtMost(92)).toBe('up to 92 moves');
    expect(en.winMoves(1)).toBe('Moves: 1');
    expect(en.decimal(10.5)).toBe('10.5');
  });
});
