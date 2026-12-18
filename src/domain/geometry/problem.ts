import { type Rng, mulberry32, pick } from '../rng';
import type { TaskLevel } from '../taskGame';
import { type Draft, type Templates, isVerdict } from './draft';
import { type Figure, lengthEnds, pointNames, resolve } from './figure';
import { type Frame, type LabelRequest, type Layout, layoutFigure } from './layout';
import { ANGLES } from './plane/angles';
import { AREA } from './plane/area';
import { CIRCLE } from './plane/circle';
import { SIMILARITY } from './plane/similarity';
import { TRIANGLES } from './plane/triangles';
import { TRIGONOMETRY } from './plane/trigonometry';
import { type View, VIEWS, project } from './solid';
import { POLYHEDRA } from './solid/polyhedra';
import { REVOLUTION } from './solid/revolution';
import { SECTIONS as SOLID_SECTIONS } from './solid/sections';
import { SPATIAL } from './solid/spatial';
import { CUBES } from './views/cubes';
import { EPURE } from './views/epure';
import { type Num, valueText } from './value';
import type { P } from './vec';

// Задачи «Геометрии» (specs/018-school-geometry/plan.md, specs/019-solid-geometry/plan.md): шаблон темы и сложности →
// проверка, что подписи помещаются; у объёмной — ещё выбор исходного вида.

export const PLANE_TOPICS = ['angles', 'triangles', 'similarity', 'circle', 'area', 'trigonometry'] as const;
export type PlaneTopic = (typeof PLANE_TOPICS)[number];
export const SOLID_TOPICS = ['polyhedra', 'revolution', 'spatial', 'sections'] as const;
export type SolidTopic = (typeof SOLID_TOPICS)[number];
export const VIEWS_TOPICS = ['cubes', 'epure'] as const;
export type ViewsTopic = (typeof VIEWS_TOPICS)[number];
export type Topic = PlaneTopic | SolidTopic | ViewsTopic;

/** Разделы «Геометрии» и их темы. */
export const SECTIONS = ['plane', 'solid', 'views'] as const;
export type Section = (typeof SECTIONS)[number];
export const TOPICS_OF: Readonly<Record<Section, readonly Topic[]>> = { plane: PLANE_TOPICS, solid: SOLID_TOPICS, views: VIEWS_TOPICS };
export const ALL_TOPICS: readonly Topic[] = [...PLANE_TOPICS, ...SOLID_TOPICS, ...VIEWS_TOPICS];

export const TEMPLATES: Readonly<Record<Topic, Readonly<Record<TaskLevel, Templates>>>> = {
  angles: ANGLES,
  triangles: TRIANGLES,
  similarity: SIMILARITY,
  circle: CIRCLE,
  area: AREA,
  trigonometry: TRIGONOMETRY,
  polyhedra: POLYHEDRA,
  revolution: REVOLUTION,
  spatial: SPATIAL,
  sections: SOLID_SECTIONS,
  cubes: CUBES,
  epure: EPURE,
};

export interface Problem extends Draft {
  topic: Topic;
  level: TaskLevel;
  kind: string;
  layout: Layout;
  /** Объёмная задача: исходный вид и поле, общее для всех поворотов. */
  view?: View;
  frame?: Frame;
}

/** Сколько раз пробовать другие числа, прежде чем перебрать виды по порядку. */
const ATTEMPTS = 40;

const isAngle = (figure: Figure, name: string) => resolve(figure, name).startsWith('∠');
const measureText = (figure: Figure, name: string, v: Num) => `${valueText(v)}${isAngle(figure, name) ? '°' : ''}`;

/** Данное в условии: «∠A = 50°», «AB = 13», «sin A = 3/5». */
export const givenText = (figure: Figure, name: string, v: Num) => `${name} = ${measureText(figure, name, v)}`;
/** Ответ записью: «∠C = 70°»; ответ словом — в словаре (src/i18n/geometry.ts). */
export const answerText = ({ figure, find, answer }: Draft) => (isVerdict(answer) ? '' : givenText(figure, find, answer));

/** Что подписать на чертеже: видимые на нём данные (длины и углы) и искомое, если его можно показать. */
export function labelsOf({ figure, given, find, answer, solid, space, askAt }: Draft): LabelRequest[] {
  // На объёмном чертеже и эпюре подписывается только то, что начерчено до разбора: иначе «?» висит в воздухе.
  const drawn = (a: string, b: string) =>
    (!solid && !space) ||
    [...(figure.lines ?? []), ...(figure.dashed ?? [])].some((path) => {
      const names = pointNames(path);
      return names.some((n, i) => (n === a && names[i + 1] === b) || (n === b && names[i + 1] === a));
    });
  const shown = (name: string, asked: boolean) => {
    if (typeof figure.names?.[name] === 'number') return false;
    const full = resolve(figure, name);
    if (full.startsWith('∠')) {
      const [a, v, b] = pointNames(full.slice(1));
      return drawn(a!, v!) && drawn(v!, b!);
    }
    const ends = lengthEnds(full);
    if (ends) return drawn(...ends);
    return asked && /^(S|P|C|ring|sector|arc)\(/.test(full);
  };
  const asked: LabelRequest[] = askAt
    ? [{ name: '', text: '?', value: '', at: askAt }]
    : !isVerdict(answer) && shown(find, true)
      ? [{ name: find, text: '?', value: measureText(figure, find, answer) }]
      : [];
  return [
    ...Object.entries(given)
      .filter(([name]) => shown(name, false))
      .map(([name, v]) => ({ name, text: measureText(figure, name, v) })),
    ...asked,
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
  if (draft.solid) {
    // Справа или слева — случайно; дальше — первый вид, в котором подписи помещаются.
    const views = rng() < 0.5 ? VIEWS : [VIEWS[1]!, VIEWS[0]!, ...VIEWS.slice(2)];
    for (const view of views) {
      const { figure, frame } = project(draft.solid, view);
      const placed = { ...draft, figure };
      const layout = layoutFigure(figure, labelsOf(placed), { frame });
      if (layout) return { ...placed, topic, level, kind, layout, view, frame };
    }
    return null;
  }
  // Виды и эпюр не отражаются: у них право и лево что-то значат.
  const fixed = draft.space !== undefined || draft.key !== undefined;
  const figure = !fixed && rng() < 0.5 ? mirror(draft.figure) : draft.figure;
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
export const problemKey = ({ kind, given, facts, find, key }: Draft & { kind: string }) =>
  JSON.stringify([kind, given, facts, find, key]);
