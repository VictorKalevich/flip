import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../rng';
import { RECENT_LIMIT, newTaskGame, nextTask } from '../taskGame';
import { type GeometryOptions, geometrySource } from './geometryGame';
import { PLANE_TOPICS, SOLID_TOPICS, VIEWS_TOPICS, problemKey } from './problem';

const ALL: GeometryOptions = {
  geometrySection: 'plane',
  planeTopics: PLANE_TOPICS,
  solidTopics: SOLID_TOPICS,
  viewsTopics: VIEWS_TOPICS,
  geometryLevel: 'medium',
  geometrySeries: false,
};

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

  it('раздел «3D» — только его темы; у объёмной задачи есть исходный вид (019)', () => {
    const problems = play({ ...ALL, geometrySection: 'solid', solidTopics: ['polyhedra', 'sections'] }, 30);
    expect(new Set(problems.map((p) => p.topic))).toEqual(new Set(['polyhedra', 'sections']));
    expect(problems.every((p) => p.solid && p.view && p.frame)).toBe(true);
  });

  it('раздел «Черчение» — только его темы (020)', () => {
    const problems = play({ ...ALL, geometrySection: 'views' }, 30);
    expect(new Set(problems.map((p) => p.topic))).toEqual(new Set(VIEWS_TOPICS));
  });

  it('серия — 10 задач', () => {
    expect(newTaskGame(geometrySource({ ...ALL, geometrySeries: true }), mulberry32(1)).total).toBe(10);
  });
});
