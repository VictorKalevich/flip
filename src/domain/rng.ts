/** Источник случайности в [0, 1), как Math.random; передаётся в домен параметром (Конституция III). */
export type Rng = () => number;

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Целое от min до max включительно. */
export function randomInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Случайный элемент непустого списка. */
export function pick<T>(items: readonly T[], rng: Rng): T {
  return items[randomInt(rng, 0, items.length - 1)]!;
}

/** Новая перемешанная копия (Фишер–Йетс). */
export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** count разных элементов в случайном порядке. */
export function sample<T>(items: readonly T[], count: number, rng: Rng): T[] {
  if (count > items.length) throw new RangeError(`sample: ${count} > ${items.length}`);
  return shuffle(items, rng).slice(0, count);
}
