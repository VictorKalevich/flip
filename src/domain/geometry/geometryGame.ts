import { pick } from '../rng';
import type { TaskGame, TaskLevel, TaskSource } from '../taskGame';
import { type PlaneTopic, type Problem, generateProblem, problemKey } from './problem';

// Какая задача «Геометрии» следующая (specs/018-school-geometry); ход игры — taskGame.ts.

export interface GeometryOptions {
  /** Отмеченные темы школьной геометрии; для игры нужна хотя бы одна. */
  planeTopics: readonly PlaneTopic[];
  geometryLevel: TaskLevel;
  /** Десять задач с итогом; иначе — без конца. */
  geometrySeries: boolean;
}

export type GeometryGame = TaskGame<Problem>;

export const geometrySource = ({ planeTopics, geometryLevel, geometrySeries }: GeometryOptions): TaskSource<Problem> => ({
  create: (previous, rng) => {
    // Темы чередуются (FR-010); в одной теме не повторяется вид.
    const topics = planeTopics.length > 1 ? planeTopics.filter((t) => t !== previous?.topic) : planeTopics;
    const topic = pick(topics, rng);
    return generateProblem(topic, geometryLevel, rng, previous?.topic === topic ? previous.kind : null);
  },
  key: problemKey,
  series: geometrySeries,
});
