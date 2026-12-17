import { describe, expect, it } from 'vitest';
import { PLANE_TOPICS, generateProblem } from '../domain/geometry/problem';
import { parseNotation } from '../domain/geometry/notation';
import { mulberry32 } from '../domain/rng';
import { TASK_LEVELS } from '../domain/taskGame';
import { geometryEn, geometryRu, localMath, problemText } from './geometry';
import { spokenMath } from './spokenMath';
import { en, ru } from './strings';

describe('слова «Геометрии» (018 FR-015)', () => {
  it('у каждой темы — название и подсказка', () => {
    for (const g of [geometryRu, geometryEn]) {
      expect(Object.keys(g.topicNames)).toEqual([...PLANE_TOPICS]);
      expect(Object.keys(g.topicHints)).toEqual([...PLANE_TOPICS]);
    }
  });

  it('условие: утверждения, данные, вопрос; данные не разрываются', () => {
    const rng = mulberry32(2);
    for (const topic of PLANE_TOPICS)
      for (const level of TASK_LEVELS)
        for (let i = 0; i < 40; i++) {
          const problem = generateProblem(topic, level, rng);
          for (const g of [geometryRu, geometryEn]) {
            const text = problemText(problem, g);
            expect(text, problem.kind).toMatch(/^[A-ZА-ЯЁ△∠]/u);
            expect(text, problem.kind).toMatch(/\.$/);
            expect(text, problem.kind).not.toMatch(/undefined|NaN|\.\.| \./);
            expect(text, problem.kind).not.toMatch(/ = /);
            for (const step of problem.steps) expect(g.notes[step.note[0]](...step.note.slice(1)), problem.kind).not.toMatch(/undefined/);
          }
        }
  });

  it('пример условия', () => {
    const draft = {
      facts: [['triangle', 'ABC'], ['altitude', 'BH', 'AC'], 'MN ∥ AC'] as const,
      given: { AB: 13, '∠A': 30 },
      find: 'AH',
      answer: 5,
      figure: { points: { A: [0, 0], B: [0, 1], C: [1, 0], H: [0, 0] } as const, lines: ['ABCA'] },
      steps: [],
    };
    expect(problemText(draft, geometryRu).replace(/\u00a0/g, ' ')).toBe(
      'Треугольник ABC. BH — высота. MN ∥ AC, AB = 13, ∠A = 30°. Найди AH.',
    );
    expect(problemText({ ...draft, ask: ['areaTriangle', 'ABC'] }, geometryEn).replace(/\u00a0/g, ' ')).toBe(
      'Triangle ABC. BH is an altitude. MN ∥ AC, AB = 13, ∠A = 30°. Find the area of triangle ABC.',
    );
  });

  it('тангенс по-русски — tg', () => {
    expect(localMath('tan A = 3/4', geometryRu)).toBe('tg A = 3/4');
    expect(localMath('tan A = 3/4', geometryEn)).toBe('tan A = 3/4');
  });

  it('VoiceOver читает запись словами', () => {
    const say = (text: string, s = ru) => spokenMath(parseNotation(text), s);
    expect(say('∠A = 50°')).toBe('угол A равно 50 градусов');
    expect(say('∠B = 22°')).toBe('угол B равно 22 градуса');
    expect(say('∠C = 1°', en)).toBe('angle C equals 1 degree');
    expect(say('BH = √{13² − 5²} = 12')).toBe('B H равно корень из открыть скобку 13 в квадрате минус 5 в квадрате закрыть скобку равно 12');
    expect(say('S = 12π')).toBe('S равно 12 пи');
    expect(say('MN ∥ AC')).toBe('M N параллельна A C');
    expect(say('A₁B₁ = 6')).toBe('A1 B1 равно 6');
    expect(say('tg A = 3/4')).toBe('тангенс A равно 3 делить на 4');
    expect(say('BK : KM = 2 : 3', en)).toBe('B K to K M equals 2 to 3');
  });
});
