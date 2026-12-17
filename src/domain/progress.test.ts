import { describe, expect, it } from 'vitest';
import { completeLevel, parseProgress, selectLevel, serializeProgress } from './progress';

const START = { level: 1, current: 1 };

describe('parseProgress', () => {
  it('прогресс прежней версии: открытый уровень выбран, тройки — с первого (012 US3, сценарий 3)', () => {
    expect(parseProgress('{"level":3}')).toEqual({ pairs: { level: 3, current: 3 }, triples: START });
    expect(parseProgress('{"level":1,"extra":true}')).toEqual({ pairs: START, triples: START });
  });

  it('читает то, что записано', () => {
    const progress = { pairs: { level: 5, current: 2 }, triples: { level: 3, current: 3 } };
    expect(parseProgress(JSON.stringify(serializeProgress(progress)))).toEqual(progress);
    expect(serializeProgress(progress)).toEqual({ level: 5, current: 2, triples: { level: 3, current: 3 } });
  });

  it.each([null, '', 'garbage', '[]', 'null', '7', '{}', '{"level":0}', '{"level":-2}', '{"level":2.5}', '{"level":"3"}'])(
    'неверные данные %j — уровень 1 (FR-021)',
    (raw) => {
      expect(parseProgress(raw)).toEqual({ pairs: START, triples: START });
    },
  );

  it.each([0, 4, 1.5, '2', null])('выбран неверный уровень %j — последний открытый', (current) => {
    expect(parseProgress(JSON.stringify({ level: 3, current })).pairs).toEqual({ level: 3, current: 3 });
  });

  it('тройки повреждены — пары читаются', () => {
    expect(parseProgress('{"level":3,"triples":7}')).toEqual({ pairs: { level: 3, current: 3 }, triples: START });
  });
});

describe('completeLevel', () => {
  const progress = { pairs: { level: 5, current: 5 }, triples: START };

  it('прохождение последнего открытого открывает следующий', () => {
    expect(completeLevel(progress, 'pairs', 5)).toEqual({ pairs: { level: 6, current: 6 }, triples: START });
    expect(completeLevel(progress, 'triples', 1)).toEqual({ pairs: progress.pairs, triples: { level: 2, current: 2 } });
  });

  it('старый уровень: открытые на месте, выбран следующий за пройденным (012 FR-004)', () => {
    expect(completeLevel(progress, 'pairs', 2).pairs).toEqual({ level: 5, current: 3 });
  });
});

describe('selectLevel', () => {
  const progress = { pairs: { level: 5, current: 5 }, triples: START };

  it('выбирает открытый уровень, за пределами — ближайший', () => {
    expect(selectLevel(progress, 'pairs', 2)).toEqual({ pairs: { level: 5, current: 2 }, triples: START });
    expect(selectLevel(progress, 'pairs', 9).pairs.current).toBe(5);
    expect(selectLevel(progress, 'triples', 0).triples.current).toBe(1);
  });
});
