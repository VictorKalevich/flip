import { describe, expect, it } from 'vitest';
import { rootOf, toNumber, value, valueText } from './value';

describe('точные значения (018 FR-005)', () => {
  it.each([
    [value(7), '7', 7],
    [value(3, { d: 2 }), '3/2', 1.5],
    [value(6, { d: 4 }), '3/2', 1.5],
    [value(6, { root: 3 }), '6√{3}', 6 * Math.sqrt(3)],
    [value(1, { root: 2 }), '√{2}', Math.SQRT2],
    [value(5, { root: 3, d: 2 }), '5√{3}/2', (5 * Math.sqrt(3)) / 2],
    [value(12, { pi: true }), '12π', 12 * Math.PI],
    [value(1, { pi: true }), 'π', Math.PI],
  ])('%j → %s', (v, text, number) => {
    expect(valueText(v)).toBe(text);
    expect(toNumber(v)).toBeCloseTo(number, 12);
  });

  it('квадрат выносится из-под корня', () => {
    expect(valueText(value(2, { root: 12 }))).toBe('4√{3}');
    expect(valueText(rootOf(144))).toBe('12');
    expect(valueText(rootOf(108))).toBe('6√{3}');
  });

  it('обычное число — тоже значение', () => {
    expect(valueText(5)).toBe('5');
    expect(toNumber(5)).toBe(5);
  });
});
