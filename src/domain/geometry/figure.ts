import { type P, angleAt, cos, dist, polygonArea, sin, tan } from './vec';

// Чертёж задачи и измерения по нему (specs/018-school-geometry/plan.md). Имя и есть измерение: «AB» — длина, «∠ABC» и
// «∠B» — угол, «S(ABC)» — площадь. На нём держатся данные, вопрос, подписи и проверка разбора.

export interface FigurePart {
  /** Имя с заглавной буквы подписывается на чертеже, со строчной — нет: это вспомогательная точка. */
  points?: Readonly<Record<string, P>>;
  /** Ломаные через точки: «ABCA». */
  lines?: readonly string[];
  /** Невидимые линии — пунктиром (фича 019). */
  dashed?: readonly string[];
  /** Кривые без имён: эллипсы оснований и контуры тел вращения; рёбра видов (фича 020). */
  curves?: ReadonlyArray<{ points: readonly P[]; dashed?: boolean }>;
  /** Тонкие линии: ось и линии связи эпюра (фича 020). */
  thin?: readonly string[];
  /** Рамки места под ответ-чертёж: левый нижний и правый верхний углы. */
  slots?: ReadonlyArray<readonly [P, P]>;
  circles?: ReadonlyArray<{ center: string; r: number }>;
  /** Прямые углы: «ACB» — с вершиной C. */
  right?: readonly string[];
  /** Группы равных отрезков: [['AB', 'BC']]. */
  equal?: ReadonlyArray<readonly string[]>;
  equalAngles?: ReadonlyArray<readonly string[]>;
  parallel?: ReadonlyArray<readonly string[]>;
}

export interface Figure extends FigurePart {
  points: Readonly<Record<string, P>>;
  /** Искомая площадь — измерение: «S(ABC)», «ring(O)». */
  fill?: string;
  /** Какой угол — ∠A, если из первой ломаной это не видно: { A: 'BAC' }. */
  angles?: Readonly<Record<string, string>>;
  /** Обозначения разбора: измерение или число. */
  names?: Readonly<Record<string, string | number>>;
  /** Построения разбора — видны вместе с ним. */
  extra?: FigurePart;
  /** Ответ-чертёж — виден, когда показан ответ (фича 020). */
  answer?: FigurePart;
  /** Подписи без измерения: «x» у оси эпюра. */
  notes?: ReadonlyArray<{ text: string; at: P }>;
}

const POINT = /[A-Za-z][₁₂]?/g;
export const pointNames = (path: string): string[] => path.match(POINT) ?? [];

export const allPoints = (figure: Figure): Readonly<Record<string, P>> => ({
  ...figure.points,
  ...figure.extra?.points,
  ...figure.answer?.points,
});

export function pointsOf(figure: Figure, path: string): P[] {
  const points = allPoints(figure);
  return pointNames(path).map((name) => {
    const point = points[name];
    if (!point) throw new Error(`Нет точки ${name}: ${path}`);
    return point;
  });
}

/** Угол при вершине: назван в angles или образован соседями по ломаной. */
function cornerOf(figure: Figure, vertex: string): string {
  const named = figure.angles?.[vertex];
  if (named) return named;
  for (const line of figure.lines ?? []) {
    const names = pointNames(line);
    const closed = names.length > 2 && names[0] === names[names.length - 1];
    const i = names.indexOf(vertex);
    if (i < 0) continue;
    const before = i > 0 ? names[i - 1] : closed ? names[names.length - 2] : undefined;
    const after = names[i + 1];
    if (before && after) return before + vertex + after;
  }
  throw new Error(`Непонятно, какой угол — ∠${vertex}`);
}

/** Имя без сокращений: «∠B» → «∠ABC», «R» → «OA», «S_{ABC}» → «S(ABC)». */
export function resolve(figure: Figure, name: string): string {
  const named = figure.names?.[name];
  if (typeof named === 'string') return named;
  if (/^∠[A-Z][₁₂]?$/.test(name)) return `∠${cornerOf(figure, name.slice(1))}`;
  return name.replace(/^S_\{(.+)\}$/, 'S($1)');
}

const isLength = (name: string) => /^[A-Za-z][₁₂]?[A-Za-z][₁₂]?$/.test(name);
export const lengthEnds = (name: string): [string, string] | null =>
  isLength(name) ? (pointNames(name) as [string, string]) : null;

const TRIG = { sin, cos, tan } as const;

export function measure(figure: Figure, name: string): number {
  const named = figure.names?.[name];
  if (typeof named === 'number') return named;
  const full = resolve(figure, name);
  const trig = /^(sin|cos|tan) (.+)$/.exec(full);
  if (trig) return TRIG[trig[1] as keyof typeof TRIG](measure(figure, `∠${trig[2]!.replace('∠', '')}`));
  if (full.startsWith('∠')) {
    const [a, v, b] = pointsOf(figure, full.slice(1));
    return angleAt(a!, v!, b!);
  }
  const call = /^(S|P|p|C|ring|sector|arc)\((.+)\)$/.exec(full);
  if (call) return measureShape(figure, call[1]!, call[2]!);
  if (isLength(full)) {
    const [a, b] = pointsOf(figure, full);
    return dist(a!, b!);
  }
  throw new Error(`Неизвестное измерение: ${name}`);
}

const radii = (figure: Figure, center: string) => {
  const own = (figure.circles ?? []).filter((c) => c.center === center).map((c) => c.r);
  if (own.length === 0) throw new Error(`Нет окружности с центром ${center}`);
  return own.sort((a, b) => b - a);
};

function measureShape(figure: Figure, kind: string, path: string): number {
  const names = pointNames(path);
  if (kind === 'S' && names.length > 1) return polygonArea(pointsOf(figure, path));
  if (kind === 'P' || kind === 'p') {
    const points = pointsOf(figure, path);
    const total = points.reduce((sum, p, i) => sum + dist(p, points[(i + 1) % points.length]!), 0);
    return kind === 'P' ? total : total / 2;
  }
  if (kind === 'sector' || kind === 'arc') {
    const share = measure(figure, `∠${path}`) / 360;
    const r = radii(figure, names[1]!)[0]!;
    return share * (kind === 'sector' ? Math.PI * r * r : 2 * Math.PI * r);
  }
  const [r, inner = 0] = radii(figure, path) as [number, number?];
  if (kind === 'C') return 2 * Math.PI * r;
  return Math.PI * (kind === 'ring' ? r * r - inner * inner : r * r);
}
