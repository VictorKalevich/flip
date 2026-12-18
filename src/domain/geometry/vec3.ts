// Точки и векторы в пространстве; z — вверх.

export type P3 = readonly [x: number, y: number, z: number];

export const add3 = (a: P3, b: P3): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub3 = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul3 = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot3 = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross3 = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const length3 = (a: P3): number => Math.hypot(a[0], a[1], a[2]);
export const dist3 = (a: P3, b: P3): number => length3(sub3(a, b));
export const unit3 = (a: P3): P3 => mul3(a, 1 / (length3(a) || 1));
export const between3 = (a: P3, b: P3, t: number): P3 => add3(a, mul3(sub3(b, a), t));
export const middle3 = (a: P3, b: P3): P3 => between3(a, b, 0.5);
export const centroid3 = (points: readonly P3[]): P3 => mul3(points.reduce(add3, [0, 0, 0]), 1 / points.length);

/** Угол avb, от 0 до 180. */
export function angle3(a: P3, v: P3, b: P3): number {
  const [p, q] = [sub3(a, v), sub3(b, v)];
  return (Math.atan2(length3(cross3(p, q)), dot3(p, q)) * 180) / Math.PI;
}

/** Нормаль плоскости через три точки. */
export const planeNormal = (a: P3, b: P3, c: P3): P3 => unit3(cross3(sub3(b, a), sub3(c, a)));

export const pointPlaneDistance = (p: P3, a: P3, b: P3, c: P3): number => Math.abs(dot3(sub3(p, a), planeNormal(a, b, c)));

export function pointLineDistance(p: P3, a: P3, b: P3): number {
  const d = sub3(b, a);
  return length3(cross3(sub3(p, a), d)) / length3(d);
}

/** Площадь плоского многоугольника в пространстве. */
export function polygonArea3(points: readonly P3[]): number {
  const sum = points.reduce<P3>((s, p, i) => add3(s, cross3(p, points[(i + 1) % points.length]!)), [0, 0, 0]);
  return length3(sum) / 2;
}

/** Объём многогранника по граням (любой обход граней): сумма объёмов пирамид с вершиной в центре. */
export function polyhedronVolume(faces: ReadonlyArray<readonly P3[]>): number {
  const center = centroid3(faces.flat());
  return faces.reduce((total, face) => {
    const normal = planeNormal(face[0]!, face[1]!, face[2]!);
    const height = Math.abs(dot3(sub3(face[0]!, center), normal));
    return total + (polygonArea3(face) * height) / 3;
  }, 0);
}
