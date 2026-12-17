import { describe, expect, it } from 'vitest';
import { addResult, averageSeconds, emptyStats, parseStats, resultKind } from './sudokuStats';

const NONE = { solved: 0, bestSeconds: null, totalSeconds: 0 };

describe('resultKind (009 FR-012)', () => {
  it.each([
    [null, 300, 'first'],
    [300, 299, 'record'],
    [300, 300, 'usual'],
    [300, 301, 'usual'],
    [0, 0, 'usual'],
  ] as const)('лучшее %s, новое %i → %s', (best, seconds, kind) => {
    expect(resultKind(best, seconds)).toBe(kind);
  });
});

describe('addResult (FR-011)', () => {
  it('решено, лучшее и среднее — только у своего уровня', () => {
    const first = addResult(emptyStats(), 'hard', 700);
    expect(first).toEqual({ easy: NONE, medium: NONE, hard: { solved: 1, bestSeconds: 700, totalSeconds: 700 }, extreme: NONE });
    const slower = addResult(first, 'hard', 900);
    expect(slower.hard).toEqual({ solved: 2, bestSeconds: 700, totalSeconds: 1600 });
    const faster = addResult(slower, 'hard', 500);
    expect(faster.hard).toEqual({ solved: 3, bestSeconds: 500, totalSeconds: 2100 });
    expect(averageSeconds(faster.hard)).toBe(700);
    expect(addResult(faster, 'easy', 60).hard).toEqual(faster.hard);
    expect(first.hard.solved).toBe(1);
  });

  it('среднее — целые секунды; без решений его нет', () => {
    expect(averageSeconds({ solved: 2, bestSeconds: 1, totalSeconds: 4 })).toBe(2);
    expect(averageSeconds({ solved: 3, bestSeconds: 1, totalSeconds: 5 })).toBe(2);
    expect(averageSeconds(NONE)).toBeNull();
  });
});

describe('parseStats (contracts/storage.md)', () => {
  it('читает сохранённое', () => {
    const stats = addResult(addResult(emptyStats(), 'easy', 60), 'extreme', 4000);
    expect(parseStats(JSON.stringify(stats))).toEqual(stats);
  });

  it.each([null, '', 'мусор', '[]', 'null', '5'])('%j — нули', (raw) => {
    expect(parseStats(raw)).toEqual(emptyStats());
  });

  it.each([
    '{"solved":-1,"bestSeconds":5,"totalSeconds":5}',
    '{"solved":1.5,"bestSeconds":5,"totalSeconds":9}',
    '{"solved":2,"bestSeconds":"5","totalSeconds":10}',
    '{"solved":2,"bestSeconds":null,"totalSeconds":10}',
    '{"solved":2,"bestSeconds":10,"totalSeconds":15}',
    '{"solved":2}',
    'null',
  ])('повреждён один уровень %s — нули только у него', (broken) => {
    const stats = parseStats(`{"easy":${broken},"hard":{"solved":1,"bestSeconds":700,"totalSeconds":700}}`);
    expect(stats.easy).toEqual(NONE);
    expect(stats.hard.bestSeconds).toBe(700);
  });
});
