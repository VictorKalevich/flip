import { describe, expect, it } from 'vitest';
import { plainText } from '../mathExpr';
import { chunks, parseNotation } from './notation';

describe('математическая запись (018 R4)', () => {
  it('корень, индекс и степень — отдельные токены, знаки — с пробелами', () => {
    expect(parseNotation('BH = √{13² − 5²} = 12')).toEqual([
      'BH',
      ' = ',
      { root: 2, body: ['13', { sup: ['2'] }, ' − ', '5', { sup: ['2'] }] },
      ' = ',
      '12',
    ]);
    expect(parseNotation('S_{ABC}')).toEqual(['S', { sub: ['ABC'] }]);
    expect(parseNotation('x³')).toEqual(['x', { sup: ['3'] }]);
  });

  it('угол, градусы, число π, отношение', () => {
    expect(parseNotation('∠A = 50°')).toEqual(['∠', 'A', ' = ', '50', '°']);
    expect(parseNotation('BK : KM = 2 : 3')).toEqual(['BK', ' : ', 'KM', ' = ', '2', ' : ', '3']);
    expect(parseNotation('6√{3}/2 · 12π')).toEqual(['6', { root: 2, body: ['3'] }, '/', '2', ' · ', '12', 'π']);
    expect(parseNotation('△A₁BC ∼ △DEF')).toEqual(['△', 'A₁BC', ' ∼ ', '△', 'DEF']);
  });

  it('слова и пробелы между ними сохраняются', () => {
    const text = 'BH — высота, sin A = 3/5.';
    expect(plainText(parseNotation(text))).toBe(text);
  });

  it('перенос — только перед «=»', () => {
    expect(chunks('AB² = 3² + 4² = 25')).toEqual(['AB²', '= 3² + 4²', '= 25']);
    expect(chunks('MN ∥ AC')).toEqual(['MN ∥ AC']);
  });

  it('незакрытая скобка — ошибка шаблона, а не тихая потеря', () => {
    expect(() => parseNotation('√{25')).toThrow();
  });
});
