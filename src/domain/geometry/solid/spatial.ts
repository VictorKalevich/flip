import { pick, randomInt } from '../../rng';
import type { TaskLevel } from '../../taskGame';
import { type Templates, by } from '../draft';
import { PYTHAGOREAN } from '../plane/numbers';
import { value, valueText } from '../value';
import { between3 } from '../vec3';
import { box, pyramid4 } from './shapes';

// «Расстояния и углы» (specs/019-solid-geometry/spec.md, FR-002): в кубе, параллелепипеде и пирамиде.

const BOX = 'ABCDA₁B₁C₁D₁';

const easy: Templates = {
  faceDiagonal: (rng) => {
    const [a, c, d] = pick(
      PYTHAGOREAN.filter(([x, z]) => z >= 0.6 * x && z <= 1.8 * x),
      rng,
    );
    const b = randomInt(rng, Math.ceil(a * 0.6), Math.ceil(a * 1.4));
    return {
      facts: [['box', BOX]],
      given: { AD: a, AB: b, 'AA₁': c },
      find: 'A₁D',
      answer: d,
      figure: { points: {} },
      solid: { ...box(a, b, c), lines: ['A₁D'] },
      steps: [by('pythagoras', `A₁D² = AD² + AA₁² = ${a}² + ${c}² = ${d * d}`, `A₁D = ${d}`)],
    };
  },

  cubeAngle: (rng) => {
    const a = randomInt(rng, 2, 10);
    return {
      facts: [['cube', BOX]],
      given: { AD: a },
      find: '∠A₁DA',
      ask: ['angleLinePlane', 'A₁D', 'ABC'],
      answer: 45,
      figure: { points: {} },
      solid: { ...box(a, a, a), lines: ['A₁D'] },
      steps: [by('projectionAngle', 'AA₁ = AD', '∠A₁DA = 45°')],
    };
  },

  pointPlane: (rng) => {
    const [a, b, c] = [randomInt(rng, 2, 9), randomInt(rng, 2, 9), randomInt(rng, 2, 9)];
    if (Math.max(a, b, c) > 2.2 * Math.min(a, b, c)) return null;
    return {
      facts: [['box', BOX]],
      given: { AD: a, AB: b, 'AA₁': c },
      find: 'C₁B₁',
      ask: ['distancePointPlane', 'C₁', 'ABB₁'],
      answer: a,
      figure: { points: {} },
      solid: box(a, b, c),
      steps: [by('edgePerpendicular', 'C₁B₁ ⊥ A₁B₁', 'C₁B₁ ⊥ BB₁', `C₁B₁ = AD = ${a}`)],
    };
  },
};

const medium: Templates = {
  pointLine: (rng) => {
    const [a, c, d] = pick(
      PYTHAGOREAN.filter(([x, z]) => z >= 0.6 * x && z <= 1.8 * x),
      rng,
    );
    const b = randomInt(rng, Math.ceil(a * 0.6), Math.ceil(a * 1.4));
    return {
      facts: [['box', BOX]],
      given: { AD: a, AB: b, 'AA₁': c },
      find: 'A₁D',
      ask: ['distancePointLine', 'A₁', 'CD'],
      answer: d,
      figure: { points: {} },
      solid: { ...box(a, b, c), extra: { lines: ['A₁D'] } },
      steps: [
        by('threePerpendiculars', 'A₁D ⊥ CD'),
        by('pythagoras', `A₁D² = AD² + AA₁² = ${a}² + ${c}² = ${d * d}`, `A₁D = ${d}`),
      ],
    };
  },

  skewEdges: (rng) => {
    const [a, b, c] = [randomInt(rng, 2, 9), randomInt(rng, 2, 9), randomInt(rng, 2, 9)];
    if (Math.max(a, b, c) > 2.2 * Math.min(a, b, c) || a === b) return null;
    return {
      facts: [['box', BOX]],
      given: { AD: a, AB: b, 'AA₁': c },
      find: 'AB',
      ask: ['distanceLines', 'AA₁', 'BC'],
      answer: b,
      figure: { points: {} },
      solid: box(a, b, c),
      steps: [by('commonPerpendicular', 'AB ⊥ AA₁', 'AB ⊥ BC', `AB = ${b}`)],
    };
  },

  diagonalAngle: (rng) => {
    const [a, b, d] = pick(
      PYTHAGOREAN.filter(([x, y]) => y >= 0.6 * x && y <= 1.8 * x && x + y <= 30),
      rng,
    );
    return {
      facts: [['box', BOX]],
      given: { AD: a, AB: b, 'BB₁': d },
      find: '∠B₁DB',
      ask: ['angleLinePlane', 'B₁D', 'ABC'],
      answer: 45,
      figure: { points: {} },
      solid: { ...box(a, b, d), lines: ['B₁D'], extra: { lines: ['BD'] } },
      steps: [
        by('pythagoras', `BD² = AD² + AB² = ${a}² + ${b}² = ${d * d}`, `BD = ${d}`),
        by('projectionAngle', 'BB₁ = BD', '∠B₁DB = 45°'),
      ],
    };
  },

  faceAngle: (rng) => {
    const half = randomInt(rng, 1, 6);
    const a = 2 * half;
    const shape = pyramid4(a, half * Math.sqrt(3));
    return {
      facts: [['regularPyramid', 'SABCD'], ['apothem', 'SM', 'AD']],
      given: { AD: a, SM: a },
      find: '∠SMO',
      ask: ['anglePlanes', 'SAD', 'ABC'],
      answer: 60,
      figure: { points: {} },
      solid: {
        ...shape,
        points: { ...shape.points, M: [0, -half, 0] },
        lines: ['SM'],
        extra: { lines: ['OM', 'SO'] },
      },
      steps: [
        by('apothemFoot', `OM = AD/2 = ${half}`),
        by('cosineDefinition', `cos ∠SMO = OM/SM = ${half}/${a} = 1/2`),
        by('angleByCosine', '∠SMO = 60°'),
      ],
    };
  },
};

const hard: Templates = {
  dihedralBox: (rng) => {
    const [a, b] = [randomInt(rng, 2, 9), randomInt(rng, 2, 9)];
    if (Math.max(a, b) > 2.2 * Math.min(a, b)) return null;
    return {
      facts: [['box', BOX]],
      given: { AD: a, AB: b, 'AA₁': b },
      find: '∠B₁AB',
      ask: ['anglePlanes', 'ABC', 'AB₁C₁'],
      answer: 45,
      figure: { points: {} },
      solid: { ...box(a, b, b), lines: ['AB₁C₁DA'], right: ['B₁AD'] },
      steps: [
        by('linearAngle', 'AB ⊥ AD', 'AB₁ ⊥ AD'),
        by('projectionAngle', 'BB₁ = AB', '∠B₁AB = 45°'),
      ],
    };
  },

  pointPlaneDiagonal: (rng) => {
    const k = randomInt(rng, 1, 8);
    const a = 3 * k;
    const shape = box(a, a, a);
    const H = between3(shape.points.A!, shape.points['C₁']!, 1 / 3);
    return {
      facts: [['cube', BOX]],
      given: { AD: a },
      find: 'AH',
      ask: ['distancePointPlane', 'A', 'A₁BD'],
      answer: value(k, { root: 3 }),
      figure: { points: {} },
      solid: { ...shape, lines: ['A₁BDA₁'], extra: { points: { H }, lines: ['AC₁'] } },
      steps: [
        by('compute', `AC₁ = √{3 · ${a}²} = ${valueText(value(a, { root: 3 }))}`),
        by('diagonalThird', `AH = AC₁/3 = ${valueText(value(k, { root: 3 }))}`),
      ],
    };
  },

  pointDiagonal: (rng) => {
    const k = randomInt(rng, 1, 8);
    const a = 3 * k;
    const shape = box(a, a, a);
    const H = between3(shape.points.A!, shape.points['C₁']!, 1 / 3);
    return {
      facts: [['cube', BOX]],
      given: { AD: a },
      find: 'DH',
      ask: ['distancePointLine', 'D', 'AC₁'],
      answer: value(k, { root: 6 }),
      figure: { points: {} },
      solid: { ...shape, lines: ['AC₁'], extra: { points: { H }, lines: ['DC₁', 'DH'] } },
      steps: [
        by('compute', `DC₁ = ${valueText(value(a, { root: 2 }))}`, `AC₁ = ${valueText(value(a, { root: 3 }))}`),
        by('areaTwoWays', `DH = AD · DC₁/AC₁ = ${a} · ${valueText(value(a, { root: 2 }))}/(${valueText(value(a, { root: 3 }))})`),
        by('compute', `DH = ${valueText(value(k, { root: 6 }))}`),
      ],
    };
  },

  lateralAngle: (rng) => {
    const half = randomInt(rng, 2, 10);
    const a = 2 * half;
    const shape = pyramid4(a, half * Math.SQRT2);
    return {
      facts: [['regularPyramid', 'SABCD'], `SA = AD`],
      given: { AD: a },
      find: '∠SAO',
      ask: ['angleLinePlane', 'SA', 'ABC'],
      answer: 45,
      figure: { points: {} },
      solid: { ...shape, extra: { lines: ['AO', 'SO'] } },
      steps: [
        by('squareDiagonal', `AC = ${valueText(value(a, { root: 2 }))}`, `AO = AC/2 = ${valueText(value(half, { root: 2 }))}`),
        by('cosineDefinition', `cos ∠SAO = AO/SA = ${valueText(value(half, { root: 2 }))}/${a} = √{2}/2`),
        by('angleByCosine', '∠SAO = 45°'),
      ],
    };
  },
};

export const SPATIAL: Readonly<Record<TaskLevel, Templates>> = { easy, medium, hard };
