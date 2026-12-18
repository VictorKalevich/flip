import { type Rng, pick, randomInt } from '../../rng';
import type { TaskLevel } from '../../taskGame';
import { type Draft, type Templates, by } from '../draft';
import type { FigurePart } from '../figure';
import type { P } from '../vec';
import {
  type Heights,
  type Segment2,
  type ViewName,
  countIsUnique,
  countOf,
  frontArrow,
  isometric,
  leftIsUnique,
  topsVisible,
  viewOf,
} from './voxels';

// «Виды» (specs/020-descriptive-geometry/spec.md, FR-002): тело из кубиков, виды по ЕСКД — сверху под видом спереди, слева — справа
// от него. Чертёж — единичные отрезки; ответ-чертёж — в части answer.

const GAP = 1;

/** Случайное тело: столбики на поле w × d, высота до top; пустые клетки есть, но тело не распадается на ряды. */
function body(rng: Rng, w: number, d: number, top: number): Heights | null {
  const h = Array.from({ length: d }, () => Array.from({ length: w }, () => (rng() < 0.25 ? 0 : randomInt(rng, 1, top))));
  // Передний ряд и левый столбец не пустые: размер тела — ровно w × d.
  if (h[0]!.every((v) => v === 0) || h.every((row) => row[0] === 0) || h.every((row) => row[w - 1] === 0) || h[d - 1]!.every((v) => v === 0))
    return null;
  if (countOf(h) < 3) return null;
  return h;
}

const sizes = (h: Heights) => ({ X: h[0]!.length, Y: h.length, Z: Math.max(...h.flat()) });

const shift = ([a, b]: Segment2, [dx, dy]: P, k = 1): Segment2 => [
  [a[0] * k + dx, a[1] * k + dy],
  [b[0] * k + dx, b[1] * k + dy],
];

const curves = (segments: readonly Segment2[], dashed = false) => segments.map(([a, b]) => ({ points: [a, b], dashed }));

/** Вид на своём месте листа. */
function placed(h: Heights, view: ViewName): { origin: P; size: [number, number]; part: FigurePart } {
  const { X, Y } = sizes(h);
  const origin: P = view === 'top' ? [0, 0] : view === 'front' ? [0, Y + GAP] : [X + GAP, Y + GAP];
  const { lines, dashed, size } = viewOf(h, view);
  return {
    origin,
    size,
    part: { curves: [...curves(lines.map((s) => shift(s, origin))), ...curves(dashed.map((s) => shift(s, origin)), true)] },
  };
}

const merge = (...parts: FigurePart[]): FigurePart => ({ curves: parts.flatMap((p) => p.curves ?? []) });

/** Изометрия в прямоугольнике [x0, y0] — [x1, y1] листа; со стрелкой взгляда спереди, если по рисунку строят виды. */
function iso(h: Heights, [x0, y0]: P, [x1, y1]: P, arrow = true): FigurePart {
  const segments = [...isometric(h), ...(arrow ? frontArrow(h) : [])];
  const xs = segments.flatMap(([a, b]) => [a[0], b[0]]);
  const ys = segments.flatMap(([a, b]) => [a[1], b[1]]);
  const k = Math.min((x1 - x0) / (Math.max(...xs) - Math.min(...xs)), (y1 - y0) / (Math.max(...ys) - Math.min(...ys)));
  const dx = (x0 + x1) / 2 - (k * (Math.max(...xs) + Math.min(...xs))) / 2;
  const dy = (y0 + y1) / 2 - (k * (Math.max(...ys) + Math.min(...ys))) / 2;
  return { curves: curves(segments.map((s) => shift(s, [dx, dy], k))) };
}

/** Рамка места ответа вокруг вида и её центр. */
function slot(origin: P, [w, v]: [number, number]): { slots: Array<[P, P]>; center: P } {
  const pad = 0.3;
  return {
    slots: [
      [
        [origin[0] - pad, origin[1] - pad],
        [origin[0] + w + pad, origin[1] + v + pad],
      ],
    ],
    center: [origin[0] + w / 2, origin[1] + v / 2],
  };
}

const VIEW_VERDICT = { front: 'viewFront', top: 'viewTop', left: 'viewLeft' } as const;
const key = (h: Heights) => JSON.stringify(h);
const rows = (h: Heights) => h.map((row) => row.join(' ')).join(' / ');

/** Высоты, которые видны на виде: наибольшие по столбцам или рядам. */
const frontLine = (h: Heights) => h[0]!.map((_, x) => Math.max(...h.map((row) => row[x] ?? 0))).join(', ');
const leftLine = (h: Heights) => [...h].reverse().map((row) => Math.max(...row)).join(', ');
const heightsSeen = (h: Heights, view: ViewName) => (view === 'front' ? frontLine(h) : view === 'left' ? leftLine(h) : rows(h));

function count(w: number, d: number, top: number): Templates[string] {
  return (rng): Draft | null => {
    const h = body(rng, w, d, top);
    if (!h || !topsVisible(h)) return null;
    const { X, Y, Z } = sizes(h);
    const total = countOf(h);
    return {
      facts: [['cubesBody']],
      given: {},
      find: '',
      ask: ['countCubes'],
      answer: { verdict: 'cubeCount', args: [String(total)] },
      figure: { points: {}, ...iso(h, [0, 0], [X + Y, Z + (X + Y) / 2], false) },
      key: key(h),
      steps: [by('columnHeights', rows(h)), by('sumOfParts', `${h.flat().filter((v) => v > 0).join(' + ')} = ${total}`)],
    };
  };
}

function whichView(w: number, d: number, top: number): Templates[string] {
  return (rng): Draft | null => {
    const h = body(rng, w, d, top);
    if (!h || !topsVisible(h)) return null;
    const drawn = (['front', 'top', 'left'] as const).map((v) => JSON.stringify(viewOf(h, v)));
    if (new Set(drawn).size < 3) return null;
    const view = pick(['front', 'top', 'left'] as const, rng);
    const { X, Y, Z } = sizes(h);
    const shown = viewOf(h, view);
    const offset: P = [X + Y + 1.5, 0];
    return {
      facts: [['cubesBody'], ['pictureAndView']],
      given: {},
      find: '',
      ask: ['whichView'],
      answer: { verdict: VIEW_VERDICT[view] },
      figure: {
        points: {},
        curves: [
          ...(iso(h, [0, 0], [X + Y, Z + (X + Y) / 2]).curves ?? []),
          ...curves(shown.lines.map((s) => shift(s, offset))),
          ...curves(shown.dashed.map((s) => shift(s, offset)), true),
        ],
      },
      key: `${key(h)}${view}`,
      steps: [by(['viewHeights', view], heightsSeen(h, view))],
    };
  };
}

function findView(w: number, d: number, top: number, view: ViewName): Templates[string] {
  return (rng): Draft | null => {
    const h = body(rng, w, d, top);
    if (!h || !topsVisible(h)) return null;
    const { X, Y, Z } = sizes(h);
    const answer = viewOf(h, view);
    const offset: P = [X + Y + 1.5, 0];
    const room = slot(offset, answer.size);
    return {
      facts: [['cubesBody'], ['pictureGiven']],
      given: {},
      find: '',
      ask: ['findView', view],
      answer: { verdict: 'drawn', args: [view] },
      figure: {
        points: {},
        ...iso(h, [0, 0], [X + Y, Z + (X + Y) / 2]),
        slots: room.slots,
        answer: { curves: [...curves(answer.lines.map((s) => shift(s, offset))), ...curves(answer.dashed.map((s) => shift(s, offset)), true)] },
      },
      askAt: room.center,
      key: `${key(h)}${view}`,
      steps: [by(['viewHeights', view], heightsSeen(h, view))],
    };
  };
}

function leftFromTwo(w: number, d: number, top: number): Templates[string] {
  return (rng): Draft | null => {
    const h = body(rng, w, d, top);
    if (!h || !leftIsUnique(h)) return null;
    const [front, under, left] = [placed(h, 'front'), placed(h, 'top'), placed(h, 'left')];
    const room = slot(left.origin, left.size);
    return {
      facts: [['cubesBody'], ['viewsGiven']],
      given: {},
      find: '',
      ask: ['findView', 'left'],
      answer: { verdict: 'drawn', args: ['left'] },
      figure: { points: {}, ...merge(front.part, under.part), slots: room.slots, answer: left.part },
      askAt: room.center,
      key: key(h),
      steps: [by('rowsFromTop'), by(['viewHeights', 'left'], leftLine(h))],
    };
  };
}

function threeViews(w: number, d: number, top: number): Templates[string] {
  return (rng): Draft | null => {
    const h = body(rng, w, d, top);
    if (!h || !topsVisible(h)) return null;
    const { X, Y } = sizes(h);
    const views = (['front', 'top', 'left'] as const).map((v) => placed(h, v));
    const boxes = views.map((v) => slot(v.origin, v.size));
    // Изображение — справа внизу, на месте, свободном от видов.
    const picture = iso(h, [X + GAP, 0], [X + GAP + Math.max(Y, 2.2), Math.max(Y, 2) - 0.2]);
    return {
      facts: [['cubesBody'], ['pictureGiven']],
      given: {},
      find: '',
      ask: ['threeViews'],
      answer: { verdict: 'drawn', args: ['all'] },
      figure: { points: {}, ...picture, slots: boxes.flatMap((b) => b.slots), answer: merge(...views.map((v) => v.part)) },
      askAt: boxes[0]!.center,
      key: key(h),
      steps: [
        by(['viewHeights', 'front'], frontLine(h)),
        by(['viewHeights', 'top'], rows(h)),
        by(['viewHeights', 'left'], leftLine(h)),
      ],
    };
  };
}

function countFromViews(w: number, d: number, top: number): Templates[string] {
  return (rng): Draft | null => {
    const h = body(rng, w, d, top);
    if (!h || !countIsUnique(h)) return null;
    const total = countOf(h);
    return {
      facts: [['cubesBody'], ['threeViewsGiven']],
      given: {},
      find: '',
      ask: ['countCubes'],
      answer: { verdict: 'cubeCount', args: [String(total)] },
      figure: { points: {}, ...merge(...(['front', 'top', 'left'] as const).map((v) => placed(h, v).part)) },
      key: key(h),
      steps: [
        by('heightsFromViews', rows(h)),
        by('sumOfParts', `${h.flat().filter((v) => v > 0).join(' + ')} = ${total}`),
      ],
    };
  };
}

export const CUBES: Readonly<Record<TaskLevel, Templates>> = {
  easy: {
    count: count(2, 2, 3),
    whichView: whichView(2, 2, 2),
    frontView: findView(2, 2, 2, 'front'),
  },
  medium: {
    leftFromTwo: leftFromTwo(2, 2, 3),
    topView: findView(3, 2, 2, 'top'),
    countFromViews: countFromViews(2, 2, 3),
  },
  hard: {
    leftFromTwo: leftFromTwo(3, 3, 3),
    threeViews: threeViews(3, 2, 3),
    countFromViews: countFromViews(3, 3, 3),
  },
};
