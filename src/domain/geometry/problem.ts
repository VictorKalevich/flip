import { type Rng, mulberry32, pick } from '../rng';
import type { TaskLevel } from '../taskGame';
import type { Draft, Templates } from './draft';
import { type Figure, resolve } from './figure';
import { type LabelRequest, type Layout, layoutFigure } from './layout';
import { ANGLES } from './plane/angles';
import { AREA } from './plane/area';
import { CIRCLE } from './plane/circle';
import { SIMILARITY } from './plane/similarity';
import { TRIANGLES } from './plane/triangles';
import { TRIGONOMETRY } from './plane/trigonometry';
import { type Num, valueText } from './value';
import type { P } from './vec';

// Задачи «Геометрии» (specs/018-school-geometry/plan.md): шаблон темы и сложности → проверка, что подписи помещаются.

export const PLANE_TOPICS = ['angles', 'triangles', 'similarity', 'circle', 'area', 'trigonometry'] as const;
export type PlaneTopic = (typeof PLANE_TOPICS)[number];
export type Topic = PlaneTopic;

export const TEMPLATES: Readonly<Record<Topic, Readonly<Record<TaskLevel, Templates>>>> = {
  angles: ANGLES,
  triangles: TRIANGLES,
  similarity: SIMILARITY,
  circle: CIRCLE,
  area: AREA,
  trigonometry: TRIGONOMETRY,
};

export interface Problem extends Draft {
  topic: Topic;
  level: TaskLevel;
  kind: string;
  layout: Layout;
}

/** Сколько раз пробовать другие числа, прежде чем перебрать виды по порядку. */
const ATTEMPTS = 40;

const isAngle = (figure: Figure, name: string) => resolve(figure, name).startsWith('∠');
const measureText = (figure: Figure, name: string, v: Num) => `${valueText(v)}${isAngle(figure, name) ? '°' : ''}`;

/** Данное в условии: «∠A = 50°», «AB = 13», «sin A = 3/5». */
export const givenText = (figure: Figure, name: string, v: Num) => `${name} = ${measureText(figure, name, v)}`;
export const answerText = ({ figure, find, answer }: Draft) => givenText(figure, find, answer);

/** Что подписать на чертеже: данные, которые на нём видны, и искомое. */
function labelsOf({ figure, given, find, answer }: Draft): LabelRequest[] {
  const drawable = (name: string) => {
    const full = resolve(figure, name);
    return !/^(sin|cos|tan) |^S\(|^P\(|^p\(|^ring\(|^sector\(/.test(full) && typeof figure.names?.[name] !== 'number';
  };
  return [
    ...Object.entries(given)
      .filter(([name]) => drawable(name))
      .map(([name, v]) => ({ name, text: measureText(figure, name, v) })),
    { name: find, text: '?', value: measureText(figure, find, answer) },
  ];
}

/** Зеркально — чтобы чертежи одного вида не были одинаковыми. */
function mirror(figure: Figure): Figure {
  const flip = (points: Readonly<Record<string, P>> | undefined) =>
    points && Object.fromEntries(Object.entries(points).map(([name, [x, y]]) => [name, [-x, y] as P]));
  return { ...figure, points: flip(figure.points)!, ...(figure.extra ? { extra: { ...figure.extra, points: flip(figure.extra.points) } } : {}) };
}

function attempt(topic: Topic, level: TaskLevel, kind: string, rng: Rng): Problem | null {
  const draft = TEMPLATES[topic][level][kind]!(rng);
  if (!draft) return null;
  const figure = rng() < 0.5 ? mirror(draft.figure) : draft.figure;
  const placed = { ...draft, figure };
  const layout = layoutFigure(figure, labelsOf(placed));
  return layout && { ...placed, topic, level, kind, layout };
}

export const kindsOf = (topic: Topic, level: TaskLevel): string[] => Object.keys(TEMPLATES[topic][level]);

/** Другого вида, чем previous, если в теме их несколько. */
export function generateProblem(topic: Topic, level: TaskLevel, rng: Rng, previous: string | null = null): Problem {
  const all = kindsOf(topic, level);
  const kinds = all.length > 1 ? all.filter((k) => k !== previous) : all;
  for (let i = 0; i < ATTEMPTS; i++) {
    const problem = attempt(topic, level, pick(kinds, rng), rng);
    if (problem) return problem;
  }
  // Случайность «застряла» — перебираем виды и числа по порядку: задача будет при любой.
  for (let seed = 1; seed < 1000; seed++) {
    const problem = attempt(topic, level, kinds[seed % kinds.length]!, mulberry32(seed));
    if (problem) return problem;
  }
  throw new Error(`Не создаётся задача: ${topic}, ${level}`);
}

/** Одинаковый ключ — та же задача. */
export const problemKey = ({ kind, given, facts, find }: Draft & { kind: string }) =>
  JSON.stringify([kind, given, facts, find]);
