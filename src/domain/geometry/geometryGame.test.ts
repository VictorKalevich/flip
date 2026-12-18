import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../rng';
import { RECENT_LIMIT, newTaskGame, nextTask } from '../taskGame';
import { type GeometryOptions, geometrySource } from './geometryGame';
import { PLANE_TOPICS, problemKey } from './problem';

const ALL: GeometryOptions = { planeTopics: PLANE_TOPICS, geometryLevel: 'medium', geometrySeries: false };

function play(options: GeometryOptions, count: number) {
  const rng = mulberry32(3);
  const source = geometrySource(options);
  const games = [newTaskGame(source, rng)];
  while (games.length < count) games.push(nextTask(games[games.length - 1]!, source, rng));
  return games.map((g) => g.task);
}

describe('ход игры «Геометрия» (018 US3)', () => {
  it('только отмеченные темы и выбранная сложность; тема не идёт дважды подряд (FR-010)', () => {
    const problems = play({ ...ALL, planeTopics: ['circle', 'area'] }, 60);
    expect(new Set(problems.map((p) => p.topic))).toEqual(new Set(['circle', 'area']));
    expect(problems.every((p) => p.level === 'medium')).toBe(true);
    expect(problems.filter((p, i) => p.topic === problems[i - 1]?.topic)).toEqual([]);
  });

  it('одна тема — без повторов среди последних 10 и без одного вида подряд', () => {
    const problems = play({ ...ALL, planeTopics: ['angles'] }, 80);
    const keys = problems.map(problemKey);
    expect(keys.filter((k, i) => keys.slice(Math.max(0, i - RECENT_LIMIT), i).includes(k))).toEqual([]);
    expect(problems.filter((p, i) => p.kind === problems[i - 1]?.kind)).toEqual([]);
  });

  it('все отмеченные темы встречаются', () => {
    expect(new Set(play(ALL, 60).map((p) => p.topic))).toEqual(new Set(PLANE_TOPICS));
  });

  it('серия — 10 задач', () => {
    expect(newTaskGame(geometrySource({ ...ALL, geometrySeries: true }), mulberry32(1)).total).toBe(10);
  });
});
