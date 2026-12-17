import { describe, expect, it } from 'vitest';
import { NO_STATS, addSolved, levelSummary, parseEquationStats } from './equationStats';

const stats = [
  ['linear', 12],
  ['linear', null],
  ['linear', 20],
  ['system', 40],
] as const;
const played = stats.reduce((all, [type, seconds]) => addSolved(all, type, 'medium', seconds), NO_STATS);

describe('сколько задач разобрано (015 US5)', () => {
  it('по типам и всего; время — только у задач на время', () => {
    expect(levelSummary(played, 'medium')).toEqual({
      total: 4,
      best: 12,
      average: 24,
      types: [
        { type: 'linear', count: 3 },
        { type: 'system', count: 1 },
      ],
    });
  });

  it('у каждой сложности свой счёт; пусто — нулевой', () => {
    expect(levelSummary(played, 'hard')).toEqual({ total: 0, best: null, average: null, types: [] });
    expect(levelSummary(addSolved(played, 'linear', 'hard', null), 'hard')).toMatchObject({ total: 1, best: null, average: null });
  });

  it('читает записанное, повреждённое пропускает', () => {
    expect(parseEquationStats(JSON.stringify(played))).toEqual(played);
    const damaged = { counts: { 'linear-easy': 2, 'power-easy': -1, 'system-easy': '3' }, times: { 'linear-easy': { count: 1 } } };
    expect(parseEquationStats(JSON.stringify(damaged))).toEqual({ counts: { 'linear-easy': 2 }, times: {} });
    for (const raw of [null, '', 'garbage', 'null', '7', '[]', '{"counts":7}']) expect(parseEquationStats(raw)).toEqual(NO_STATS);
  });
});
