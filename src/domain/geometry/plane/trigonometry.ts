import { pick, randomInt } from '../../rng';
import type { TaskLevel } from '../../taskGame';
import { type Templates, by } from '../draft';
import { type Value, value, valueText } from '../value';
import { type P, add, circumcenter, dist, polar, sin } from '../vec';
import { ANGLE_60, ANGLE_120, type Sides, bySides } from './numbers';

// «Синусы и косинусы» (specs/018-school-geometry/research.md, R2).

/** Треугольник с углом A между AB и AC. */
const atA = (ab: number, ac: number, angle: number) => ({ A: [0, 0] as P, B: polar(angle, ab), C: [ac, 0] as P });

const SINES = [
  [1, 2],
  [3, 5],
  [4, 5],
  [2, 3],
  [3, 4],
  [1, 3],
  [2, 5],
] as const;

/** Стороны и косинус угла между двумя первыми: знаменатель небольшой, угол не 60°, 90° и 120°. */
const COSINES = (() => {
  const out: Array<{ sides: Sides; n: number; d: number }> = [];
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  for (let a = 3; a <= 15; a++)
    for (let b = 3; b <= 15; b++)
      for (let c = Math.abs(a - b) + 2; c < a + b - 1; c++) {
        const [top, bottom] = [a * a + b * b - c * c, 2 * a * b];
        const g = gcd(Math.abs(top), bottom);
        const [n, d] = [top / g, bottom / g];
        if (d <= 8 && Math.abs(n / d) < 0.85 && n !== 0 && d !== 2 && a !== b && c >= 4) out.push({ sides: [a, b, c], n, d });
      }
  return out;
})();

/** ∠A, ∠B и AC/BC = sin B/sin A — точно. */
const SINE_LAW: ReadonlyArray<{ a: number; b: number; ratio: (bc: number) => Value; d: number }> = [
  { a: 30, b: 45, ratio: (bc) => value(bc, { root: 2 }), d: 1 },
  { a: 45, b: 30, ratio: (bc) => value(bc, { d: 2, root: 2 }), d: 2 },
  { a: 45, b: 60, ratio: (bc) => value(bc, { d: 2, root: 6 }), d: 2 },
  { a: 60, b: 45, ratio: (bc) => value(bc, { d: 3, root: 6 }), d: 3 },
  { a: 30, b: 120, ratio: (bc) => value(bc, { root: 3 }), d: 1 },
  { a: 120, b: 30, ratio: (bc) => value(bc, { d: 3, root: 3 }), d: 3 },
];

/** Четырёхугольник ABCD с диагональю AC: ∠B = 60°, ∠D = 120°. */
const SPLIT = ANGLE_60.flatMap(([ab, bc, ac]) =>
  ANGLE_120.filter((t) => t[2] === ac).map(([ad, cd]) => ({ ab, bc, ac, ad, cd })),
);

const easy: Templates = {
  cosine60: (rng) => {
    const [ab, ac, bc] = pick(ANGLE_60, rng);
    return {
      facts: [['triangle', 'ABC']],
      given: { AB: ab, AC: ac, '∠A': 60 },
      find: 'BC',
      answer: bc,
      figure: { points: atA(ab, ac, 60), lines: ['ABCA'] },
      steps: [by('cosineLaw', `BC² = ${ab}² + ${ac}² − 2 · ${ab} · ${ac} · cos 60° = ${bc * bc}`, `BC = √{${bc * bc}} = ${bc}`)],
    };
  },

  areaBySine: (rng) => {
    const [ab, ac] = [randomInt(rng, 4, 16), randomInt(rng, 4, 16)];
    const angle = pick([30, 150], rng);
    if ((ab * ac) % 4 !== 0 || Math.max(ab, ac) > 2.2 * Math.min(ab, ac) || (angle === 150 && ab > ac)) return null;
    return {
      facts: [['triangle', 'ABC']],
      given: { AB: ab, AC: ac, '∠A': angle },
      find: 'S',
      ask: ['areaTriangle', 'ABC'],
      answer: (ab * ac) / 4,
      figure: { points: atA(ab, ac, angle), lines: ['ABCA'], fill: 'S(ABC)', names: { S: 'S(ABC)' } },
      steps: [by('sineArea', `S = ${ab} · ${ac} · sin ${angle}°/2 = ${(ab * ac) / 4}`)],
    };
  },

  radiusBySine: (rng) => {
    const bc = randomInt(rng, 3, 15);
    const obtuse = rng() < 0.35;
    const angle = obtuse ? 150 : 30;
    const [B, C] = [polar(-120, bc), polar(-60, bc)];
    const A = polar(obtuse ? -90 + randomInt(rng, -12, 12) : 90 + randomInt(rng, -45, 45), bc);
    return {
      facts: [
        ['triangle', 'ABC'],
        ['circumscribedCircle', 'ABC', 'O'],
      ],
      given: { BC: bc, '∠A': angle },
      find: 'R',
      ask: ['circumradius'],
      answer: bc,
      figure: { points: { A, B, C, O: [0, 0] }, lines: ['ABCA', 'OB'], circles: [{ center: 'O', r: bc }], names: { R: 'OB' } },
      steps: [by('sineLawRadius', `R = BC/(2 · sin ${angle}°) = ${bc}/(2 · 1/2) = ${bc}`)],
    };
  },

  twoSines: (rng) => {
    const [[p1, q1], [p2, q2]] = [pick(SINES, rng), pick(SINES, rng)];
    if (p1 * q2 > 15 || (p1 === p2 && q1 === q2)) return null;
    const t = randomInt(rng, 1, Math.max(1, Math.floor(15 / (p1 * q2))));
    const [bc, ac] = [t * p1 * q2, t * p2 * q1];
    const [a, b] = [(Math.asin(p1 / q1) * 180) / Math.PI, (Math.asin(p2 / q2) * 180) / Math.PI];
    const ab = (ac * sin(a + b)) / sin(b);
    return {
      facts: [['triangle', 'ABC']],
      given: { BC: bc, 'sin A': value(p1, { d: q1 }), 'sin B': value(p2, { d: q2 }) },
      find: 'AC',
      answer: ac,
      figure: { points: atA(ab, ac, a), lines: ['ABCA'] },
      steps: [by('sineLaw', 'AC/sin B = BC/sin A', `AC = ${bc} · ${p2}/${q2}/(${p1}/${q1}) = ${ac}`)],
    };
  },
};

const medium: Templates = {
  cosine120: (rng) => {
    const [ab, ac, bc] = pick(ANGLE_120, rng);
    return {
      facts: [['triangle', 'ABC']],
      given: { AB: ab, AC: ac, '∠A': 120 },
      find: 'BC',
      answer: bc,
      figure: { points: atA(ab, ac, 120), lines: ['ABCA'] },
      steps: [
        by('cosineLaw', `BC² = ${ab}² + ${ac}² − 2 · ${ab} · ${ac} · cos 120°`),
        by('compute', `BC² = ${ab * ab} + ${ac * ac} + ${ab * ac} = ${bc * bc}`, `BC = ${bc}`),
      ],
    };
  },

  angleBySides: (rng) => {
    const angle = pick([60, 120], rng);
    const [ab, ac, bc] = pick(angle === 60 ? ANGLE_60 : ANGLE_120, rng);
    const top = ab * ab + ac * ac - bc * bc;
    return {
      facts: [['triangle', 'ABC']],
      given: { AB: ab, AC: ac, BC: bc },
      find: '∠A',
      answer: angle,
      figure: { points: atA(ab, ac, angle), lines: ['ABCA'] },
      steps: [
        by('cosineOfAngle', `cos A = (${ab}² + ${ac}² − ${bc}²)/(2 · ${ab} · ${ac}) = ${valueText(top)}/${2 * ab * ac} = ${angle === 60 ? '' : '−'}1/2`),
        by('angleByCosine', `∠A = ${angle}°`),
      ],
    };
  },

  byCosine: (rng) => {
    const { sides, n, d } = pick(COSINES, rng);
    const [ab, ac, bc] = sides;
    const angle = (Math.acos(n / d) * 180) / Math.PI;
    if (angle < 30 || angle > 140) return null;
    return {
      facts: [['triangle', 'ABC']],
      given: { AB: ab, AC: ac, 'cos A': value(n, { d }) },
      find: 'BC',
      answer: bc,
      figure: { points: atA(ab, ac, angle), lines: ['ABCA'] },
      steps: [
        by('cosineLaw', `BC² = ${ab}² + ${ac}² − 2 · ${ab} · ${ac} · (${n < 0 ? '−' : ''}${Math.abs(n)}/${d}) = ${bc * bc}`, `BC = ${bc}`),
      ],
    };
  },

  sideByArea: (rng) => {
    const [ab, ac] = [randomInt(rng, 4, 16), randomInt(rng, 4, 16)];
    const angle = pick([30, 150], rng);
    if ((ab * ac) % 4 !== 0 || Math.max(ab, ac) > 2.2 * Math.min(ab, ac) || (angle === 150 && ab > ac)) return null;
    const area = (ab * ac) / 4;
    return {
      facts: [['triangle', 'ABC']],
      given: { AB: ab, '∠A': angle, 'S_{ABC}': area },
      find: 'AC',
      answer: ac,
      figure: { points: atA(ab, ac, angle), lines: ['ABCA'], names: { S: 'S(ABC)' } },
      steps: [by('sineArea', `S = AB · AC · sin A/2`), by('sideFromArea', `AC = 2 · ${area}/(${ab} · sin ${angle}°) = ${ac}`)],
    };
  },
};

const hard: Templates = {
  thirdAngle: (rng) => {
    const { a, b, ratio, d } = pick(SINE_LAW, rng);
    const c = 180 - a - b;
    const bc = d * randomInt(rng, 2, Math.floor(18 / d));
    const answer = ratio(bc);
    const ac = (bc * sin(b)) / sin(a);
    return {
      facts: [['triangle', 'ABC']],
      given: { BC: bc, '∠A': a, '∠C': c },
      find: 'AC',
      answer,
      figure: { points: { C: [0, 0], A: [ac, 0], B: polar(c, bc) }, lines: ['ABCA'] },
      steps: [
        by('triangleSum', `∠B = 180° − ${a}° − ${c}° = ${b}°`),
        by('sineLaw', 'AC/sin B = BC/sin A', `AC = ${bc} · sin ${b}°/sin ${a}° = ${valueText(answer)}`),
      ],
    };
  },

  radiusBySides: (rng) => {
    const [ca, cb, ab] = pick(ANGLE_60, rng);
    const R = value(ab, { d: 3, root: 3 });
    const C: P = [0, 0];
    const [A, B] = [[ca, 0] as P, polar(60, cb)];
    return {
      facts: [
        ['triangle', 'ABC'],
        ['circumscribedCircle', 'ABC', 'O'],
      ],
      given: { CA: ca, CB: cb, '∠C': 60 },
      find: 'R',
      ask: ['circumradius'],
      answer: R,
      figure: {
        points: { A, B, C, O: circumcenter(A, B, C) },
        lines: ['ABCA', 'OA'],
        circles: [{ center: 'O', r: ab / Math.sqrt(3) }],
        names: { R: 'OA' },
      },
      steps: [
        by('cosineLaw', `AB² = ${ca}² + ${cb}² − 2 · ${ca} · ${cb} · cos 60° = ${ab * ab}`, `AB = ${ab}`),
        by('sineLawRadius', `R = AB/(2 · sin 60°) = ${ab}/√{3} = ${valueText(R)}`),
      ],
    };
  },

  areaByCosine: (rng) => {
    const angle = pick([60, 120], rng);
    const [ab, ac, bc] = pick(angle === 60 ? ANGLE_60 : ANGLE_120, rng);
    const area = value(ab * ac, { d: 4, root: 3 });
    const sign = angle === 60 ? '' : '−';
    return {
      facts: [['triangle', 'ABC']],
      given: { AB: ab, AC: ac, BC: bc },
      find: 'S',
      ask: ['areaTriangle', 'ABC'],
      answer: area,
      figure: { points: atA(ab, ac, angle), lines: ['ABCA'], fill: 'S(ABC)', names: { S: 'S(ABC)' } },
      steps: [
        by('cosineOfAngle', `cos A = (${ab}² + ${ac}² − ${bc}²)/(2 · ${ab} · ${ac}) = ${sign}1/2`),
        by('sineFromCosine', `sin A = √{1 − 1/4} = √{3}/2`),
        by('sineArea', `S = ${ab} · ${ac} · √{3}/2/2 = ${valueText(area)}`),
      ],
    };
  },

  diagonal: (rng) => {
    const [ab, ad, ac] = pick(ANGLE_120, rng);
    if (ab === ad) return null;
    const B = polar(60, ab);
    return {
      facts: [['parallelogram', 'ABCD']],
      given: { AB: ab, AD: ad, '∠A': 60 },
      find: 'AC',
      answer: ac,
      figure: { points: { A: [0, 0], B, C: add(B, [ad, 0]), D: [ad, 0] }, lines: ['ABCDA', 'AC'], angles: { A: 'BAD', B: 'ABC' } },
      steps: [
        by('neighbourOfParallelogram', '∠B = 180° − 60° = 120°', `BC = AD = ${ad}`),
        by('cosineLaw', `AC² = ${ab}² + ${ad}² − 2 · ${ab} · ${ad} · cos 120° = ${ac * ac}`, `AC = ${ac}`),
      ],
    };
  },

  quadrilateral: (rng) => {
    const { ab, bc, ac, ad, cd } = pick(SPLIT, rng);
    const top = bySides(ad, cd, ac);
    const bottom = bySides(ab, bc, ac);
    const B: P = [bottom.B[0], -bottom.B[1]];
    const D = top.B;
    if (dist(B, D) < ac * 0.5) return null;
    return {
      facts: [['quadrilateral', 'ABCD']],
      given: { AB: ab, BC: bc, AD: ad, '∠B': 60, '∠D': 120 },
      find: 'CD',
      answer: cd,
      figure: { points: { A: [0, 0], B, C: [ac, 0], D }, lines: ['ABCDA', 'AC'], angles: { B: 'ABC', D: 'ADC' }, names: { x: 'CD' } },
      steps: [
        by('cosineLaw', `AC² = ${ab}² + ${bc}² − 2 · ${ab} · ${bc} · cos 60° = ${ac * ac}`),
        by(['cosineLawX', 'CD', 'ACD'], `${ac * ac} = ${ad}² + x² − 2 · ${ad} · x · cos 120°`),
        by('quadraticRoot', `x² + ${ad}x − ${ac * ac - ad * ad} = 0`, `x = ${cd}`),
      ],
    };
  },
};

export const TRIGONOMETRY: Readonly<Record<TaskLevel, Templates>> = { easy, medium, hard };
