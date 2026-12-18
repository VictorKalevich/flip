import { pick } from '../rng';
import type { TaskGame, TaskLevel, TaskSource } from '../taskGame';
import {
  type PlaneTopic,
  type Problem,
  type Section,
  type SolidTopic,
  type Topic,
  type ViewsTopic,
  generateProblem,
  problemKey,
} from './problem';

// Какая задача «Геометрии» следующая (specs/018-school-geometry, specs/019-solid-geometry, specs/020-descriptive-geometry); ход
// игры — taskGame.ts.

export interface GeometryOptions {
  /** Раздел, из которого задачи (фича 019). */
  geometrySection: Section;
  /** Отмеченные темы разделов; для игры нужна хотя бы одна в выбранном. */
  planeTopics: readonly PlaneTopic[];
  solidTopics: readonly SolidTopic[];
  viewsTopics: readonly ViewsTopic[];
  geometryLevel: TaskLevel;
  /** Десять задач с итогом; иначе — без конца. */
  geometrySeries: boolean;
}

export type GeometryGame = TaskGame<Problem>;

/** Отмеченные темы выбранного раздела. */
export const sectionTopics = ({ geometrySection, planeTopics, solidTopics, viewsTopics }: GeometryOptions): readonly Topic[] =>
  ({ plane: planeTopics, solid: solidTopics, views: viewsTopics })[geometrySection];

export const geometrySource = (options: GeometryOptions): TaskSource<Problem> => {
  const topics = sectionTopics(options);
  return {
    create: (previous, rng) => {
      // Темы чередуются (FR-010); в одной теме не повторяется вид.
      const choice = topics.length > 1 ? topics.filter((t) => t !== previous?.topic) : topics;
      const topic = pick(choice, rng);
      return generateProblem(topic, options.geometryLevel, rng, previous?.topic === topic ? previous.kind : null);
    },
    key: problemKey,
    series: options.geometrySeries,
  };
};
