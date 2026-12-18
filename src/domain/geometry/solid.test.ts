import { describe, expect, it } from 'vitest';
import { type Solid, VIEWS, isHidden, measure3, project, viewBasis } from './solid';
import { type P3, add3, between3, dot3, mul3, sub3 } from './vec3';

/** Куб ABCDA₁B₁C₁D₁ с ребром 2: AD — спереди, AB уходит назад. */
const cube: Solid = {
  points: {
    A: [0, 0, 0],
    B: [0, 2, 0],
    C: [2, 2, 0],
    D: [2, 0, 0],
    'A₁': [0, 0, 2],
    'B₁': [0, 2, 2],
    'C₁': [2, 2, 2],
    'D₁': [2, 0, 2],
  },
  faces: ['ABCD', 'A₁B₁C₁D₁', 'AA₁D₁D', 'BB₁C₁C', 'AA₁B₁B', 'DD₁C₁C'],
  edges: ['ABCDA', 'A₁B₁C₁D₁A₁', 'AA₁', 'BB₁', 'CC₁', 'DD₁'],
  lines: ['AC₁', 'A₁C₁'],
  names: { V: 'volume' },
};

/** Невидима ли точка — перебором: луч к зрителю проходит сквозь куб [0, 2]³? */
function behindCube(p: P3, toViewer: P3): boolean {
  for (let t = 0.02; t < 6; t += 0.01) {
    const q = add3(p, mul3(toViewer, t));
    if (q.every((x) => x > 1e-6 && x < 2 - 1e-6)) return true;
  }
  return false;
}

describe('пространство (019)', () => {
  it('измерения: длины, углы, площадь сечения, объём по граням', () => {
    expect(measure3(cube, 'AC₁')).toBeCloseTo(2 * Math.sqrt(3));
    expect(measure3(cube, '∠A₁AD')).toBeCloseTo(90);
    expect(measure3(cube, '∠C₁AC')).toBeCloseTo((Math.atan(1 / Math.SQRT2) * 180) / Math.PI);
    expect(measure3(cube, 'S(ACC₁A₁)')).toBeCloseTo(4 * Math.SQRT2);
    expect(measure3(cube, 'V')).toBeCloseTo(8);
    expect(measure3(cube, 'P(ABCD)')).toBeCloseTo(8);
  });

  it('видимость рёбер и отрезков — как у перебора лучей (SC-005)', () => {
    for (const view of [...VIEWS, { yaw: 30, pitch: 40 }, { yaw: 150, pitch: 10 }]) {
      const { toViewer } = viewBasis(view);
      for (const path of ['AB', 'BC', 'CD', 'DA', 'A₁B₁', 'B₁C₁', 'C₁D₁', 'D₁A₁', 'AA₁', 'BB₁', 'CC₁', 'DD₁', 'AC₁', 'A₁C₁']) {
        const [a, b] = path.match(/[A-Z]₁?/g)!.map((n) => cube.points[n]!);
        // Середина ребра лежит на гранях; луч от неё чуть сдвинут наружу куба, чтобы не задеть свою грань.
        const mid = between3(a!, b!, 0.5);
        const out = add3(mid, mul3(sub3(mid, [1, 1, 1]), 1e-4));
        expect(isHidden(cube, path, view), `${path} ${JSON.stringify(view)}`).toBe(behindCube(out, toViewer));
      }
    }
  });

  it('проекция: вид сверху вниз в экране — z вверх; масштаб не зависит от поворота', () => {
    const one = project(cube, VIEWS[0]!);
    const two = project(cube, { yaw: 20, pitch: 60 });
    expect(one.figure.points['A₁']![1]).toBeGreaterThan(one.figure.points.A![1]);
    expect(one.frame.radius).toBeCloseTo(two.frame.radius);
    expect(one.figure.lines).toEqual(expect.arrayContaining(['AB', 'CD'].filter((p) => !isHidden(cube, p, VIEWS[0]!))));
    expect([...(one.figure.lines ?? []), ...(one.figure.dashed ?? [])].length).toBe(14);
  });

  it('базис вида ортонормирован', () => {
    for (const view of VIEWS) {
      const { right, up, toViewer } = viewBasis(view);
      expect(dot3(right, up)).toBeCloseTo(0);
      expect(dot3(right, toViewer)).toBeCloseTo(0);
      expect(dot3(up, toViewer)).toBeCloseTo(0);
    }
  });

  it('цилиндр: верхний эллипс виден весь, у нижнего задняя половина — пунктиром; ось внутри — пунктиром', () => {
    const cylinder: Solid = {
      points: { O: [0, 0, 0], 'O₁': [0, 0, 3], A: [1, 0, 0] },
      bodies: [{ kind: 'cylinder', base: 'O', top: 'O₁', r: 1 }],
      lines: ['OO₁', 'OA'],
    };
    const { figure } = project(cylinder, VIEWS[0]!);
    const curves = figure.curves ?? [];
    expect(curves.filter((c) => c.dashed).length).toBeGreaterThan(0);
    expect(curves.filter((c) => !c.dashed).length).toBeGreaterThan(0);
    expect(figure.dashed).toEqual(expect.arrayContaining(['OO₁', 'OA']));
  });
});
