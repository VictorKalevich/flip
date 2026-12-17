import { describe, expect, it } from 'vitest';
import { mulberry32, pick, randomInt, sample, shuffle } from './rng';

describe('randomInt и pick', () => {
  it('целое от min до max включительно, встречаются все значения', () => {
    const rng = mulberry32(3);
    const seen = new Set(Array.from({ length: 500 }, () => randomInt(rng, -2, 3)));
    expect([...seen].sort((a, b) => a - b)).toEqual([-2, -1, 0, 1, 2, 3]);
    expect(randomInt(() => 0, 4, 9)).toBe(4);
    expect(randomInt(() => 0.9999999, 4, 9)).toBe(9);
  });

  it('случайный элемент списка', () => {
    const rng = mulberry32(5);
    const seen = new Set(Array.from({ length: 200 }, () => pick(['a', 'b', 'c'], rng)));
    expect([...seen].sort()).toEqual(['a', 'b', 'c']);
  });
});

describe('mulberry32', () => {
  it('одно зерно — одна последовательность в [0, 1)', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    for (let i = 0; i < 1000; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  it('разные зёрна — разные последовательности', () => {
    const a = mulberry32(1);
    const b = mulberry32(2);
    expect([a(), a(), a()]).not.toEqual([b(), b(), b()]);
  });
});

describe('shuffle', () => {
  const items = Array.from({ length: 20 }, (_, i) => i);

  it('возвращает перестановку и не меняет исходный массив', () => {
    const copy = [...items];
    const out = shuffle(items, mulberry32(7));
    expect(items).toEqual(copy);
    expect([...out].sort((x, y) => x - y)).toEqual(items);
    expect(out).not.toEqual(items);
  });

  it('детерминирован для одного зерна', () => {
    expect(shuffle(items, mulberry32(3))).toEqual(shuffle(items, mulberry32(3)));
  });

  it('пустой и одноэлементный массивы', () => {
    expect(shuffle([], mulberry32(1))).toEqual([]);
    expect(shuffle(['a'], mulberry32(1))).toEqual(['a']);
  });
});

describe('sample', () => {
  const items = ['a', 'b', 'c', 'd', 'e', 'f'];

  it('выбирает count разных элементов из набора', () => {
    for (let seed = 0; seed < 50; seed++) {
      const out = sample(items, 4, mulberry32(seed));
      expect(out).toHaveLength(4);
      expect(new Set(out).size).toBe(4);
      for (const x of out) expect(items).toContain(x);
    }
  });

  it('count = 0 и count = длине', () => {
    expect(sample(items, 0, mulberry32(1))).toEqual([]);
    expect([...sample(items, items.length, mulberry32(1))].sort()).toEqual(items);
  });

  it('count больше длины — ошибка', () => {
    expect(() => sample(items, 7, mulberry32(1))).toThrow();
  });
});
