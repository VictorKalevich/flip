import type { Solid } from '../solid';
import { type P3, add3, centroid3, cross3, dot3, mul3, planeNormal, sub3, unit3 } from '../vec3';

// Фигуры раздела «3D» (specs/019-solid-geometry): точки, грани и рёбра. ABCD — основание, AD — спереди, AB уходит назад,
// A₁B₁C₁D₁ — верх.

export const BOX_FACES = ['ABCD', 'A₁B₁C₁D₁', 'AA₁D₁D', 'BB₁C₁C', 'AA₁B₁B', 'DD₁C₁C'];
export const BOX_EDGES = ['ABCDA', 'A₁B₁C₁D₁A₁', 'AA₁', 'BB₁', 'CC₁', 'DD₁'];

/** Прямоугольный параллелепипед: AD = a, AB = b, AA₁ = c. */
export function box(a: number, b: number, c: number): Pick<Solid, 'points' | 'faces' | 'edges'> {
  return {
    points: {
      A: [0, 0, 0],
      B: [0, b, 0],
      C: [a, b, 0],
      D: [a, 0, 0],
      'A₁': [0, 0, c],
      'B₁': [0, b, c],
      'C₁': [a, b, c],
      'D₁': [a, 0, c],
    },
    faces: BOX_FACES,
    edges: BOX_EDGES,
  };
}

/** Правильная четырёхугольная пирамида SABCD со стороной основания a и высотой h; O — центр основания. */
export function pyramid4(a: number, h: number): Pick<Solid, 'points' | 'faces' | 'edges'> {
  const s = a / 2;
  return {
    points: { A: [-s, -s, 0], B: [-s, s, 0], C: [s, s, 0], D: [s, -s, 0], S: [0, 0, h], O: [0, 0, 0] },
    faces: ['ABCD', 'SAB', 'SBC', 'SCD', 'SDA'],
    edges: ['ABCDA', 'SA', 'SB', 'SC', 'SD'],
  };
}

/** Правильная треугольная пирамида SABC (основание — правильный треугольник со стороной a, высота h); O — центр. */
export function pyramid3(a: number, h: number): Pick<Solid, 'points' | 'faces' | 'edges'> {
  const r = a / Math.sqrt(3);
  const at = (deg: number): P3 => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180), 0];
  return {
    points: { A: at(210), B: at(90), C: at(330), S: [0, 0, h], O: [0, 0, 0] },
    faces: ['ABC', 'SAB', 'SBC', 'SCA'],
    edges: ['ABCA', 'SA', 'SB', 'SC'],
  };
}

/** Прямая треугольная призма ABCA₁B₁C₁ с основанием ABC и высотой h. */
export function prism3(A: P3, B: P3, C: P3, h: number): Pick<Solid, 'points' | 'faces' | 'edges'> {
  const up = (p: P3): P3 => [p[0], p[1], p[2] + h];
  return {
    points: { A, B, C, 'A₁': up(A), 'B₁': up(B), 'C₁': up(C) },
    faces: ['ABC', 'A₁B₁C₁', 'AA₁B₁B', 'BB₁C₁C', 'CC₁A₁A'],
    edges: ['ABCA', 'A₁B₁C₁A₁', 'AA₁', 'BB₁', 'CC₁'],
  };
}

/** Правильный треугольник со стороной a, центр — в начале координат, AC — спереди. */
export function regularTriangle(a: number): [P3, P3, P3] {
  const r = a / Math.sqrt(3);
  const at = (deg: number): P3 => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180), 0];
  return [at(210), at(90), at(330)];
}

/** Многоугольник сечения: пересечение плоскости через три точки с рёбрами, по порядку обхода. */
export function section(solid: Pick<Solid, 'points' | 'edges'>, p: P3, q: P3, r: P3): P3[] {
  const normal = planeNormal(p, q, r);
  const side = (x: P3) => dot3(sub3(x, p), normal);
  const found: P3[] = [];
  for (const path of solid.edges ?? []) {
    const names = path.match(/[A-Za-z][₁₂]?/g) ?? [];
    names.slice(1).forEach((name, i) => {
      const [a, b] = [solid.points[names[i]!]!, solid.points[name]!];
      const [sa, sb] = [side(a), side(b)];
      if (Math.abs(sa) < 1e-9) found.push(a);
      if (sa * sb < -1e-18) found.push(add3(a, mul3(sub3(b, a), sa / (sa - sb))));
    });
  }
  const unique = found.filter((x, i) => found.findIndex((y) => Math.hypot(...sub3(x, y)) < 1e-9) === i);
  const center = centroid3(unique);
  const u = unit3(sub3(unique[0]!, center));
  const v = cross3(normal, u);
  const angle = (x: P3) => Math.atan2(dot3(sub3(x, center), v), dot3(sub3(x, center), u));
  return unique.sort((a, b) => angle(a) - angle(b));
}
