import { describe, expect, it } from 'vitest';
import { addPlayed, addResult, averageSeconds, emptyStats, parseStats, resultKind, totalPlayed } from './sudokuStats';

const NONE = { played: 0, solved: 0, bestSeconds: null, totalSeconds: 0 };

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

describe('addResult (009 FR-011)', () => {
  it('решено, лучшее и среднее — только у своего уровня', () => {
    const first = addResult(emptyStats(), 'hard', 700);
    expect(first).toEqual({ ...emptyStats(), hard: { played: 1, solved: 1, bestSeconds: 700, totalSeconds: 700 } });
    const slower = addResult(first, 'hard', 900);
    expect(slower.hard).toEqual({ played: 2, solved: 2, bestSeconds: 700, totalSeconds: 1600 });
    const faster = addResult(slower, 'hard', 500);
    expect(faster.hard).toEqual({ played: 3, solved: 3, bestSeconds: 500, totalSeconds: 2100 });
    expect(averageSeconds(faster.hard)).toBe(700);
    expect(addResult(faster, 'easy', 60).hard).toEqual(faster.hard);
    expect(first.hard.solved).toBe(1);
  });

  it('среднее — целые секунды; без решений его нет', () => {
    expect(averageSeconds({ played: 2, solved: 2, bestSeconds: 1, totalSeconds: 4 })).toBe(2);
    expect(averageSeconds({ played: 3, solved: 3, bestSeconds: 1, totalSeconds: 5 })).toBe(2);
    expect(averageSeconds({ ...NONE, played: 4 })).toBeNull();
  });
});

describe('сыграно (010 FR-009)', () => {
  it('с подсказками и с показанным ответом — сыграно, но не решено', () => {
    const solved = addResult(emptyStats(), 'hard', 700);
    const stats = addPlayed(addPlayed(addPlayed(solved, 'hard'), 'hard'), 'insane');
    expect(stats.hard).toEqual({ played: 3, solved: 1, bestSeconds: 700, totalSeconds: 700 });
    expect(stats.insane).toEqual({ ...NONE, played: 1 });
    expect(totalPlayed(stats)).toBe(4);
    expect(totalPlayed(emptyStats())).toBe(0);
  });

  it('сыгранное без единого решения сохраняется', () => {
    const stats = addPlayed(emptyStats(), 'impossible');
    expect(parseStats(JSON.stringify(stats))).toEqual(stats);
  });

  it('данные до фичи 010: сыграно столько, сколько решено, у новых уровней — нули (FR-007)', () => {
    const stats = parseStats(
      '{"easy":{"solved":3,"bestSeconds":300,"totalSeconds":1000},"medium":{"solved":0,"bestSeconds":null,"totalSeconds":0}}',
    );
    expect(stats).toEqual({ ...emptyStats(), easy: { played: 3, solved: 3, bestSeconds: 300, totalSeconds: 1000 } });
  });

  it.each(['2', '-5', '4.5', '"9"', 'null'])('неверное число сыгранных %s — столько, сколько решено', (played) => {
    const stats = parseStats(`{"easy":{"played":${played},"solved":3,"bestSeconds":300,"totalSeconds":1000}}`);
    expect(stats.easy).toEqual({ played: 3, solved: 3, bestSeconds: 300, totalSeconds: 1000 });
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
