import { describe, expect, it } from 'vitest';
import { completeLevel, parseProgress } from './progress';

describe('parseProgress', () => {
  it('читает сохранённый уровень', () => {
    expect(parseProgress('{"level":3}')).toEqual({ level: 3 });
    expect(parseProgress('{"level":1,"extra":true}')).toEqual({ level: 1 });
  });

  it.each([null, '', 'garbage', '[]', 'null', '7', '{}', '{"level":0}', '{"level":-2}', '{"level":2.5}', '{"level":"3"}'])(
    'неверные данные %j — уровень 1 (FR-021)',
    (raw) => {
      expect(parseProgress(raw)).toEqual({ level: 1 });
    },
  );
});

describe('completeLevel', () => {
  it('прохождение текущего уровня открывает следующий', () => {
    expect(completeLevel({ level: 3 }, 3)).toEqual({ level: 4 });
  });

  it('повторное прохождение старого уровня не откатывает прогресс', () => {
    expect(completeLevel({ level: 5 }, 2)).toEqual({ level: 5 });
  });
});
