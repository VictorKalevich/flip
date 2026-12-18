// Точки и векторы на плоскости; y — вверх, углы — в градусах.

export type P = readonly [x: number, y: number];

const RAD = Math.PI / 180;

export const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: P, k: number): P => [a[0] * k, a[1] * k];
export const dot = (a: P, b: P): number => a[0] * b[0] + a[1] * b[1];
export const cross = (a: P, b: P): number => a[0] * b[1] - a[1] * b[0];
export const length = (a: P): number => Math.hypot(a[0], a[1]);
export const dist = (a: P, b: P): number => length(sub(a, b));
export const unit = (a: P): P => mul(a, 1 / (length(a) || 1));
/** Влево от направления a. */
export const normal = (a: P): P => [-a[1], a[0]];
/** Точка отрезка: t = 0 — a, t = 1 — b. */
export const between = (a: P, b: P, t: number): P => add(a, mul(sub(b, a), t));
export const middle = (a: P, b: P): P => between(a, b, 0.5);

export const sin = (degrees: number): number => Math.sin(degrees * RAD);
export const cos = (degrees: number): number => Math.cos(degrees * RAD);
export const tan = (degrees: number): number => Math.tan(degrees * RAD);

/** Точка на расстоянии r от центра в направлении degrees. */
export const polar = (degrees: number, r = 1, center: P = [0, 0]): P => add(center, [r * cos(degrees), r * sin(degrees)]);
export const direction = (a: P): number => Math.atan2(a[1], a[0]) / RAD;

/** Угол avb, от 0 до 180. */
export function angleAt(a: P, v: P, b: P): number {
  const [p, q] = [sub(a, v), sub(b, v)];
  return Math.abs(Math.atan2(cross(p, q), dot(p, q))) / RAD;
}

/** Основание перпендикуляра из p на прямую ab. */
export function foot(p: P, a: P, b: P): P {
  const d = sub(b, a);
  return add(a, mul(d, dot(sub(p, a), d) / dot(d, d)));
}

/** Пересечение прямых ab и cd. */
export function intersection(a: P, b: P, c: P, d: P): P {
  const [p, q] = [sub(b, a), sub(d, c)];
  return add(a, mul(p, cross(sub(c, a), q) / cross(p, q)));
}

/** Центр описанной окружности. */
export function circumcenter(a: P, b: P, c: P): P {
  const [m, n] = [middle(a, b), middle(b, c)];
  return intersection(m, add(m, normal(sub(b, a))), n, add(n, normal(sub(c, b))));
}

export function incenter(a: P, b: P, c: P): P {
  const [x, y, z] = [dist(b, c), dist(a, c), dist(a, b)];
  return mul(add(add(mul(a, x), mul(b, y)), mul(c, z)), 1 / (x + y + z));
}

/** Площадь многоугольника. */
export const polygonArea = (points: readonly P[]): number =>
  Math.abs(points.reduce((s, p, i) => s + cross(p, points[(i + 1) % points.length]!), 0)) / 2;

export const centroid = (points: readonly P[]): P => mul(points.reduce(add, [0, 0]), 1 / points.length);
