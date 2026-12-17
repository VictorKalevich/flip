import { describe, expect, it } from 'vitest';
import {
  LAST_RESULTS,
  NO_RESULTS,
  type Results,
  addResult,
  addToBook,
  average,
  parseBook,
  parseResults,
  resultKind,
  resultsOf,
} from './results';

const played = (values: number[], better: 'less' | 'more'): Results =>
  values.reduce((results, value) => addResult(results, value, better), NO_RESULTS);

describe('addResult', () => {
  it('считает, сколько раз, лучшее, сумму и последние — последний первым', () => {
    expect(played([14, 12, 20], 'less')).toEqual({ count: 3, best: 12, total: 46, last: [20, 12, 14] });
    expect(played([7, 10, 4], 'more')).toEqual({ count: 3, best: 10, total: 21, last: [4, 10, 7] });
  });

  it('последних — не больше пяти', () => {
    const results = played([1, 2, 3, 4, 5, 6, 7], 'more');
    expect(results.last).toEqual([7, 6, 5, 4, 3]);
    expect(results.last).toHaveLength(LAST_RESULTS);
    expect(results.count).toBe(7);
  });
});

describe('average', () => {
  it('среднее; без результатов — нет', () => {
    expect(average(NO_RESULTS)).toBeNull();
    expect(average(played([10, 11], 'less'))).toBe(10.5);
  });
});

describe('resultKind', () => {
  it.each([
    [null, 5, 'less', 'first'],
    [6, 5, 'less', 'record'],
    [5, 5, 'less', 'usual'],
    [4, 5, 'less', 'usual'],
    [4, 5, 'more', 'record'],
    [5, 5, 'more', 'usual'],
  ] as const)('лучшее %s, результат %i, лучше %s — %s', (best, value, better, kind) => {
    expect(resultKind(best, value, better)).toBe(kind);
  });
});

describe('результаты по условиям игры', () => {
  const book = addToBook(addToBook({}, 'pairs-3', 14, 'less'), 'triples-3', 20, 'less');

  it('у каждого условия свои', () => {
    expect(resultsOf(book, 'pairs-3')).toEqual({ count: 1, best: 14, total: 14, last: [14] });
    expect(resultsOf(addToBook(book, 'pairs-3', 12, 'less'), 'pairs-3')).toMatchObject({ count: 2, best: 12 });
    expect(resultsOf(book, 'triples-3').best).toBe(20);
    expect(resultsOf(book, 'pairs-4')).toBe(NO_RESULTS);
  });

  it('читает записанное, повреждённые условия пропускает', () => {
    expect(parseBook(JSON.stringify(book))).toEqual(book);
    expect(parseBook(JSON.stringify({ ...book, 'pairs-5': { count: 1 }, 'pairs-6': null }))).toEqual(book);
    for (const raw of [null, '', 'garbage', 'null', '7', '[]']) expect(parseBook(raw)).toEqual({});
  });
});

describe('parseResults', () => {
  it('читает сохранённое', () => {
    const results = played([14, 12, 20], 'less');
    expect(parseResults(JSON.parse(JSON.stringify(results)))).toEqual(results);
  });

  it.each([
    null,
    undefined,
    7,
    [],
    {},
    { count: 0, best: null, total: 0, last: [] },
    { count: 2, best: 12, total: 26 },
    { count: 2, best: 12, total: 26, last: [] },
    { count: 2, best: 12, total: 26, last: [12, 14, 15] },
    { count: 2, best: -1, total: 26, last: [12] },
    { count: 2, best: 12, total: 2.5, last: [12] },
    { count: 2, best: '12', total: 26, last: [12] },
    { count: 9, best: 12, total: 200, last: [12, 13, 14, 15, 16, 17] },
    { count: 2, best: 12, total: 26, last: [12, 'x'] },
  ])('повреждённое %j — без результатов', (data) => {
    expect(parseResults(data)).toEqual(NO_RESULTS);
  });
});
