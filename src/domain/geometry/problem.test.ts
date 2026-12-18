import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../rng';
import { TASK_LEVELS, type TaskLevel } from '../taskGame';
import { checkProblem, evaluate, measurerOf } from './checkProblem';
import { isVerdict } from './draft';
import { overlaps } from './layout';
import { ALL_TOPICS, type Problem, type Topic, answerText, generateProblem, kindsOf, problemKey } from './problem';
import { toNumber } from './value';

const COUNT = 300;
/** Действий разбора на сложности (FR-003, FR-009). */
const MAX_STEPS: Record<TaskLevel, number> = { easy: 2, medium: 3, hard: 6 };

const cases = ALL_TOPICS.flatMap((topic) => TASK_LEVELS.map((level) => [topic, level] as const));

function play(topic: Topic, level: TaskLevel, count = COUNT, seed = 1): Problem[] {
  const rng = mulberry32(seed);
  const problems: Problem[] = [];
  for (let i = 0; i < count; i++) problems.push(generateProblem(topic, level, rng, problems.at(-1)?.kind ?? null));
  return problems;
}

describe('задачи школьной геометрии и 3D (018, 019)', () => {
  describe.each(cases)('%s, %s', (topic, level) => {
    const problems = play(topic, level);

    it('данные, ответ, условие и каждое действие разбора верны по чертежу (SC-001, FR-009)', () => {
      const errors = problems.flatMap((p) => checkProblem(p).map((e) => `${p.kind}: ${e}`));
      expect([...new Set(errors)].slice(0, 10)).toEqual([]);
    });

    it('подписи не задевают линий и друг друга (SC-003)', () => {
      const errors = problems.flatMap((p) => overlaps(p.layout).map((e) => `${p.kind}: ${e}`));
      expect([...new Set(errors)].slice(0, 10)).toEqual([]);
    });

    it('видов не меньше 3, задач не меньше 30, один вид не идёт подряд (SC-002, FR-010)', () => {
      expect(kindsOf(topic, level).length).toBeGreaterThanOrEqual(3);
      expect(new Set(problems.map((p) => p.kind))).toEqual(new Set(kindsOf(topic, level)));
      expect(new Set(problems.map(problemKey)).size).toBeGreaterThanOrEqual(30);
      expect(problems.filter((p, i) => p.kind === problems[i - 1]?.kind)).toEqual([]);
    });

    it(`разбор — от 1 до ${MAX_STEPS[level]} действий, каждое с вычислением; у ответа словом — довод`, () => {
      for (const p of problems) {
        expect(p.steps.length, p.kind).toBeGreaterThanOrEqual(1);
        expect(p.steps.length, p.kind).toBeLessThanOrEqual(MAX_STEPS[level]);
        if (isVerdict(p.answer)) continue;
        for (const step of p.steps) expect(step.lines.length, p.kind).toBeGreaterThan(0);
      }
    });

    it('ответ удобный (FR-005)', () => {
      for (const problem of problems) {
        const { answer, kind, find } = problem;
        if (isVerdict(answer)) continue;
        if (typeof answer === 'number') {
          expect(Number.isInteger(answer), `${kind}: ${answer}`).toBe(true);
          continue;
        }
        expect(Number.isInteger(answer.n) && answer.d <= 5, kind).toBe(true);
        if (level !== 'hard') expect(answer.d === 1 && answer.root === 1, `${kind}: ${find}`).toBe(true);
        expect(toNumber(answer)).toBeCloseTo(evaluate(measurerOf(problem), find), 6);
      }
    });
  });

  it('ответ — с именем искомого', () => {
    const problem = play('angles', 'easy', 1)[0]!;
    expect(answerText(problem)).toMatch(/^∠\w+ = \d+°$/);
  });

  it('задача создаётся быстро (SC-006)', () => {
    const rng = mulberry32(5);
    const start = performance.now();
    let n = 0;
    for (const [topic, level] of cases) for (let i = 0; i < 20; i++, n++) generateProblem(topic, level, rng);
    expect((performance.now() - start) / n).toBeLessThan(16);
  });

  it('задача создаётся при любой случайности', () => {
    for (const [topic, level] of cases) expect(generateProblem(topic, level, () => 0).topic).toBe(topic);
  });
});
