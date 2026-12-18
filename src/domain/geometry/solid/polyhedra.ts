import { pick, randomInt } from '../../rng';
import type { TaskLevel } from '../../taskGame';
import { type Templates, by } from '../draft';
import { PYTHAGOREAN, isWhole } from '../plane/numbers';
import type { Solid } from '../solid';
import { polygonArea3 } from '../vec3';
import { rootOf, value, valueText } from '../value';
import { box, prism3, pyramid3, pyramid4, regularTriangle } from './shapes';

// «Многогранники» (specs/019-solid-geometry/spec.md, FR-002).

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** Рёбра параллелепипеда с целой диагональю: a² + b² + c² = d². */
export const QUADRUPLES = range(1, 12).flatMap((a) =>
  range(a, 12).flatMap((b) =>
    range(b, 14)
      .map((c) => [a, b, c, Math.sqrt(a * a + b * b + c * c)] as const)
      .filter(([x, y, z, d]) => isWhole(d) && x >= 2 && z <= 3 * x && y <= 3 * x),
  ),
);

/** Объём многогранника считает solid.ts по граням — независимо от формулы шаблона. */
const withVolume = (shape: Pick<Solid, 'points' | 'faces' | 'edges'>, more: Partial<Solid> = {}): Solid => ({
  ...shape,
  ...more,
  names: { V: 'volume', S: 'surface', ...more.names },
});

const easy: Templates = {
  boxVolume: (rng) => {
    const [a, b, c] = [randomInt(rng, 2, 9), randomInt(rng, 2, 9), randomInt(rng, 2, 9)];
    if (Math.max(a, b, c) > 2.5 * Math.min(a, b, c)) return null;
    const solid = withVolume(box(a, b, c));
    return {
      facts: [['box', 'ABCDA₁B₁C₁D₁']],
      given: { AD: a, AB: b, 'AA₁': c },
      find: 'V',
      ask: ['volumeBox'],
      answer: a * b * c,
      figure: { points: {} },
      solid,
      steps: [by('boxVolume', `V = AD · AB · AA₁ = ${a} · ${b} · ${c} = ${a * b * c}`)],
    };
  },

  cubeSurface: (rng) => {
    const a = randomInt(rng, 2, 12);
    return {
      facts: [['cube', 'ABCDA₁B₁C₁D₁']],
      given: { AD: a },
      find: 'S',
      ask: ['surfaceCube'],
      answer: 6 * a * a,
      figure: { points: {} },
      solid: withVolume(box(a, a, a)),
      steps: [by('cubeSurface', `S = 6 · AD² = 6 · ${a}² = ${6 * a * a}`)],
    };
  },

  pyramidVolume: (rng) => {
    const [a, h] = [randomInt(rng, 2, 10), randomInt(rng, 2, 12)];
    if ((a * a * h) % 3 !== 0 || h > 1.6 * a || h < 0.5 * a) return null;
    return {
      facts: [['regularPyramid', 'SABCD'], ['height3', 'SO', 'ABC']],
      given: { AD: a, SO: h },
      find: 'V',
      ask: ['volumePyramid'],
      answer: (a * a * h) / 3,
      figure: { points: {} },
      solid: withVolume(pyramid4(a, h), { lines: ['SO'], right: ['SOD'] }),
      steps: [by('pyramidVolume', `V = AD² · SO/3 = ${a}² · ${h}/3 = ${(a * a * h) / 3}`)],
    };
  },

  prismVolume: (rng) => {
    const [ac, bc, h] = [randomInt(rng, 2, 8), randomInt(rng, 2, 8), randomInt(rng, 2, 10)];
    if ((ac * bc * h) % 2 !== 0 || Math.max(ac, bc) > 2 * Math.min(ac, bc) || h > 2 * Math.max(ac, bc)) return null;
    const shape = prism3([ac, 0, 0], [0, bc, 0], [0, 0, 0], h);
    return {
      facts: [['rightPrism', 'ABCA₁B₁C₁', 'C']],
      given: { AC: ac, BC: bc, 'CC₁': h },
      find: 'V',
      ask: ['volumePrism'],
      answer: (ac * bc * h) / 2,
      figure: { points: {} },
      solid: withVolume(shape, { right: ['ACB'] }),
      steps: [by('prismVolume', `V = AC · BC/2 · CC₁ = ${ac} · ${bc}/2 · ${h} = ${(ac * bc * h) / 2}`)],
    };
  },
};

const medium: Templates = {
  boxDiagonal: (rng) => {
    const [a, b, c, d] = pick(QUADRUPLES, rng);
    const [x, y, z] = rng() < 0.5 ? [a, b, c] : [b, c, a];
    return {
      facts: [['box', 'ABCDA₁B₁C₁D₁']],
      given: { AD: x, AB: y, 'AA₁': z },
      find: 'AC₁',
      answer: d,
      figure: { points: {} },
      solid: withVolume(box(x, y, z), { lines: ['AC₁'] }),
      steps: [by('boxDiagonal', `AC₁² = AD² + AB² + AA₁² = ${x}² + ${y}² + ${z}² = ${d * d}`, `AC₁ = √{${d * d}} = ${d}`)],
    };
  },

  apothem: (rng) => {
    const [half, h, ap] = pick(
      PYTHAGOREAN.filter(([p, q]) => q >= p * 0.8 && q <= 3 * p),
      rng,
    );
    const shape = pyramid4(2 * half, h);
    return {
      facts: [['regularPyramid', 'SABCD'], ['height3', 'SO', 'ABC'], ['apothem', 'SM', 'AD']],
      given: { AD: 2 * half, SO: h },
      find: 'SM',
      answer: ap,
      figure: { points: {} },
      solid: withVolume(
        { ...shape, points: { ...shape.points, M: [0, -half, 0] } },
        { lines: ['SO', 'SM'], right: ['SOD'], extra: { lines: ['OM'] } },
      ),
      steps: [
        by('apothemFoot', `OM = AD/2 = ${half}`),
        by('pythagoras', `SM² = SO² + OM² = ${h}² + ${half}² = ${ap * ap}`, `SM = ${ap}`),
      ],
    };
  },

  lateral: (rng) => {
    const [half, h, ap] = pick(
      PYTHAGOREAN.filter(([p, q]) => q >= p * 0.8 && q <= 3 * p),
      rng,
    );
    const shape = pyramid4(2 * half, h);
    const side = polygonArea3(['S', 'A', 'D'].map((n) => shape.points[n]!));
    return {
      facts: [['regularPyramid', 'SABCD'], ['height3', 'SO', 'ABC']],
      given: { AD: 2 * half, SO: h },
      find: 'S',
      ask: ['lateralPyramid'],
      answer: 4 * half * ap,
      figure: { points: {} },
      solid: withVolume(
        { ...shape, points: { ...shape.points, M: [0, -half, 0] } },
        { lines: ['SO'], right: ['SOD'], names: { S: 4 * side, SM: 'SM' }, extra: { lines: ['SM', 'OM'] } },
      ),
      steps: [
        by('pythagoras', `SM² = SO² + OM² = ${h}² + ${half}² = ${ap * ap}`, `SM = ${ap}`),
        by('lateralArea', `S = 4 · AD · SM/2 = 4 · ${2 * half} · ${ap}/2 = ${4 * half * ap}`),
      ],
    };
  },

  cubeByVolume: (rng) => {
    const a = randomInt(rng, 2, 10);
    return {
      facts: [['cube', 'ABCDA₁B₁C₁D₁'], `V = ${a ** 3}`],
      given: {},
      find: 'S',
      ask: ['surfaceCube'],
      answer: 6 * a * a,
      figure: { points: {} },
      solid: withVolume(box(a, a, a)),
      steps: [by('cubeEdge', `AD³ = ${a ** 3}`, `AD = ${a}`), by('cubeSurface', `S = 6 · ${a}² = ${6 * a * a}`)],
    };
  },
};

const hard: Templates = {
  cubeDiagonal: (rng) => {
    const a = randomInt(rng, 2, 12);
    return {
      facts: [['cube', 'ABCDA₁B₁C₁D₁']],
      given: { AD: a },
      find: 'AC₁',
      answer: value(a, { root: 3 }),
      figure: { points: {} },
      solid: withVolume(box(a, a, a), { lines: ['AC₁'], extra: { lines: ['AC'] } }),
      steps: [
        by('pythagoras', `AC² = ${a}² + ${a}² = ${2 * a * a}`),
        by(['spaceDiagonal', 'CC₁', 'ABC'], `AC₁² = AC² + CC₁² = ${2 * a * a} + ${a * a} = ${3 * a * a}`),
        by('compute', `AC₁ = √{${3 * a * a}} = ${valueText(value(a, { root: 3 }))}`),
      ],
    };
  },

  lateralEdge: (rng) => {
    const [half, h] = [randomInt(rng, 1, 6), randomInt(rng, 2, 12)];
    if (h < 1.4 * half || h > 4 * half) return null;
    const a = 2 * half;
    const square = h * h + 2 * half * half;
    const answer = rootOf(square);
    return {
      facts: [['regularPyramid', 'SABCD'], ['height3', 'SO', 'ABC']],
      given: { AD: a, SO: h },
      find: 'SA',
      answer,
      figure: { points: {} },
      solid: withVolume(pyramid4(a, h), { lines: ['SO'], right: ['SOA'], extra: { lines: ['AO'] } }),
      steps: [
        by('squareDiagonal', `AC² = ${a}² + ${a}² = ${2 * a * a}`, `AO² = AC²/4 = ${2 * half * half}`),
        by('pythagoras', `SA² = SO² + AO² = ${h * h} + ${2 * half * half} = ${square}`, `SA = ${valueText(answer)}`),
      ],
    };
  },

  tetrahedron: (rng) => {
    const k = randomInt(rng, 1, 4);
    const a = 3 * k;
    const h = a * Math.sqrt(2 / 3);
    const shape = pyramid3(a, h);
    return {
      facts: [['tetrahedron', 'SABC'], ['height3', 'SO', 'ABC']],
      given: { AB: a },
      find: 'SO',
      answer: value(k, { root: 6 }),
      figure: { points: {} },
      solid: withVolume(shape, { lines: ['SO'], right: ['SOA'], extra: { lines: ['AO'] } }),
      steps: [
        by('centroidDistance', `AO = AB/√{3} = ${valueText(value(a, { d: 3, root: 3 }))}`),
        by('pythagoras', `SO² = SA² − AO² = ${a * a} − ${a * a / 3} = ${(2 * a * a) / 3}`, `SO = ${valueText(value(k, { root: 6 }))}`),
      ],
    };
  },

  prismVolume: (rng) => {
    const [half, h] = [randomInt(rng, 1, 5), randomInt(rng, 2, 10)];
    const a = 2 * half;
    if (h > 2.5 * a || h < 0.5 * a) return null;
    const [A, B, C] = regularTriangle(a);
    const answer = value(a * a * h, { d: 4, root: 3 });
    return {
      facts: [['regularPrism', 'ABCA₁B₁C₁']],
      given: { AB: a, 'AA₁': h },
      find: 'V',
      ask: ['volumePrism'],
      answer,
      figure: { points: {} },
      solid: withVolume(prism3(A, B, C, h)),
      steps: [
        by('equilateralArea', `S_{ABC} = AB² · √{3}/4 = ${valueText(value(a * a, { d: 4, root: 3 }))}`),
        by('prismVolume', `V = S_{ABC} · AA₁ = ${valueText(value(a * a, { d: 4, root: 3 }))} · ${h} = ${valueText(answer)}`),
      ],
    };
  },
};

export const POLYHEDRA: Readonly<Record<TaskLevel, Templates>> = { easy, medium, hard };
