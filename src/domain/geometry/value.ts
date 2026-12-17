// Точное значение ответа или данного: n/d · √root · π (specs/018-school-geometry/plan.md).

export interface Value {
  n: number;
  d: number;
  root: number;
  pi: boolean;
}

/** Целое — просто число. */
export type Num = number | Value;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

export function value(n: number, { d = 1, root = 1, pi = false }: Partial<Omit<Value, 'n'>> = {}): Value {
  let [outer, inner] = [n, root];
  for (let k = 2; k * k <= inner; k++) {
    while (inner % (k * k) === 0) {
      inner /= k * k;
      outer *= k;
    }
  }
  const g = gcd(Math.abs(outer), d);
  return { n: outer / g, d: d / g, root: inner, pi };
}

/** √k с вынесенным квадратом. */
export const rootOf = (k: number): Value => value(1, { root: k });

export const toNumber = (v: Num): number =>
  typeof v === 'number' ? v : (v.n / v.d) * Math.sqrt(v.root) * (v.pi ? Math.PI : 1);

/** Запись для notation.ts: «6√{3}», «12π», «3/2». */
export function valueText(v: Num): string {
  if (typeof v === 'number') return v < 0 ? `−${-v}` : String(v);
  const tail = `${v.root > 1 ? `√{${v.root}}` : ''}${v.pi ? 'π' : ''}`;
  const top = tail && Math.abs(v.n) === 1 ? tail : `${Math.abs(v.n)}${tail}`;
  return `${v.n < 0 ? '−' : ''}${v.d === 1 ? top : `${top}/${v.d}`}`;
}
