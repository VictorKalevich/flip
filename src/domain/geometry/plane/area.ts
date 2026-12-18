import { pick, randomInt } from '../../rng';
import type { TaskLevel } from '../../taskGame';
import { type Templates, by } from '../draft';
import { value, valueText } from '../value';
import { type P, foot, middle, polar, sin } from '../vec';
import { HERON, PYTHAGOREAN, bySides, heronArea, isWhole, mixed, rightAtC } from './numbers';

// «Площади» (specs/018-school-geometry/research.md, R2).

/** Параллелограмм ABCD: AD = a по низу, AB = b под углом. */
const parallelogram = (a: number, b: number, angle: number) => {
  const B = polar(angle, b);
  return { A: [0, 0] as P, B, C: [B[0] + a, B[1]] as P, D: [a, 0] as P };
};

/** Трапеция ABCD: AD = a внизу, BC = b вверху, высота h. */
const trapezoid = (a: number, b: number, h: number, shift: number) => ({
  A: [0, 0] as P,
  B: [shift, h] as P,
  C: [shift + b, h] as P,
  D: [a, 0] as P,
});

const easy: Templates = {
  triangle: (rng) => {
    const [ac, h] = [randomInt(rng, 4, 16), randomInt(rng, 3, 12)];
    if ((ac * h) % 2 === 1 || h > ac * 1.1 || h < ac * 0.35) return null;
    const x = ac * (0.2 + rng() * 0.6);
    return {
      facts: [
        ['triangle', 'ABC'],
        ['altitude', 'BH', 'AC'],
      ],
      given: { AC: ac, BH: h },
      find: 'S',
      ask: ['areaTriangle', 'ABC'],
      answer: (ac * h) / 2,
      figure: { points: { A: [0, 0], B: [x, h], C: [ac, 0], H: [x, 0] }, lines: ['ABCA', 'BH'], right: ['BHC'], fill: 'S(ABC)', names: { S: 'S(ABC)' } },
      steps: [by('triangleArea', `S = AC · BH/2 = ${ac} · ${h}/2 = ${(ac * h) / 2}`)],
    };
  },

  right: (rng) => {
    const [ac, bc] = [randomInt(rng, 3, 14), randomInt(rng, 3, 14)];
    if ((ac * bc) % 2 === 1 || Math.max(ac, bc) > 2.6 * Math.min(ac, bc)) return null;
    return {
      facts: [['rightTriangle', 'ABC', 'C']],
      given: { AC: ac, BC: bc },
      find: 'S',
      ask: ['areaTriangle', 'ABC'],
      answer: (ac * bc) / 2,
      figure: { points: rightAtC(ac, bc), lines: ['ABCA'], right: ['ACB'], fill: 'S(ABC)', names: { S: 'S(ABC)' } },
      steps: [by('rightTriangleArea', `S = AC · BC/2 = ${ac} · ${bc}/2 = ${(ac * bc) / 2}`)],
    };
  },

  parallelogram: (rng) => {
    const [ad, h] = [randomInt(rng, 5, 15), randomInt(rng, 3, 10)];
    const angle = randomInt(rng, 50, 75);
    if (h > ad * 0.9) return null;
    const points = { ...parallelogram(ad, h / sin(angle), angle) };
    return {
      facts: [
        ['parallelogram', 'ABCD'],
        ['altitude', 'BH', 'AD'],
      ],
      given: { AD: ad, BH: h },
      find: 'S',
      ask: ['areaParallelogram', 'ABCD'],
      answer: ad * h,
      figure: {
        points: { ...points, H: [points.B[0], 0] },
        lines: ['ABCDA', 'BH'],
        right: ['BHD'],
        fill: 'S(ABCD)',
        names: { S: 'S(ABCD)' },
      },
      steps: [by('parallelogramArea', `S = AD · BH = ${ad} · ${h} = ${ad * h}`)],
    };
  },

  rhombus: (rng) => {
    const [ao, bo] = [randomInt(rng, 3, 12), randomInt(rng, 3, 12)];
    if (ao === bo || Math.max(ao, bo) > 2.5 * Math.min(ao, bo)) return null;
    return {
      facts: [['rhombus', 'ABCD'], ['diagonalsMeet', 'O']],
      given: { AO: ao, BO: bo },
      find: 'S',
      ask: ['areaRhombus', 'ABCD'],
      answer: 2 * ao * bo,
      figure: {
        points: { A: [-ao, 0], B: [0, bo], C: [ao, 0], D: [0, -bo], O: [0, 0] },
        lines: ['ABCDA', 'AOC', 'BOD'],
        right: ['BOC'],
        fill: 'S(ABCD)',
        names: { S: 'S(ABCD)' },
      },
      steps: [by('double', `AC = ${2 * ao}`, `BD = ${2 * bo}`), by('rhombusArea', `S = AC · BD/2 = ${2 * ao} · ${2 * bo}/2 = ${2 * ao * bo}`)],
    };
  },

  trapezoid: (rng) => {
    const [ad, bc, h] = [randomInt(rng, 8, 16), randomInt(rng, 3, 9), randomInt(rng, 3, 9)];
    if (bc > ad * 0.75 || (ad + bc) % 2 === 1 || h > ad * 0.8) return null;
    const shift = (ad - bc) * (0.2 + rng() * 0.5);
    const points = trapezoid(ad, bc, h, shift);
    return {
      facts: [
        ['trapezoid', 'ABCD', 'AD', 'BC'],
        ['altitude', 'BH', 'AD'],
      ],
      given: { AD: ad, BC: bc, BH: h },
      find: 'S',
      ask: ['areaTrapezoid', 'ABCD'],
      answer: ((ad + bc) / 2) * h,
      figure: {
        points: { ...points, H: [shift, 0] },
        lines: ['ABCDA', 'BH'],
        right: ['BHD'],
        parallel: [['BC', 'AD']],
        fill: 'S(ABCD)',
        names: { S: 'S(ABCD)' },
      },
      steps: [by('trapezoidArea', `S = (AD + BC)/2 · BH = (${ad} + ${bc})/2 · ${h} = ${((ad + bc) / 2) * h}`)],
    };
  },
};

const medium: Templates = {
  isosceles: (rng) => {
    const [half, h, side] = pick(PYTHAGOREAN, rng);
    return {
      facts: [['isosceles', 'ABC', 'AB', 'BC']],
      given: { AB: side, AC: 2 * half },
      find: 'S',
      ask: ['areaTriangle', 'ABC'],
      answer: half * h,
      figure: {
        points: bySides(side, side, 2 * half),
        lines: ['ABCA'],
        equal: [['AB', 'BC']],
        fill: 'S(ABC)',
        names: { S: 'S(ABC)' },
        extra: { points: { H: [half, 0] }, lines: ['BH'], right: ['BHC'] },
      },
      steps: [
        by('altitudeIsMedian', `AH = ${2 * half}/2 = ${half}`),
        by('pythagoras', `BH² = ${side}² − ${half}² = ${h * h}`, `BH = ${h}`),
        by('triangleArea', `S = ${2 * half} · ${h}/2 = ${half * h}`),
      ],
    };
  },

  secondHeight: (rng) => {
    const [ad, cd] = [randomInt(rng, 6, 16), randomInt(rng, 5, 14)];
    const h = randomInt(rng, Math.ceil(cd * 0.6), cd - 1);
    const area = ad * h;
    if (!isWhole(area / cd) || ad === cd) return null;
    const angle = (Math.asin(h / cd) * 180) / Math.PI;
    const points = parallelogram(ad, cd, angle);
    const K = foot(points.B, points.C, points.D);
    if (K[0] <= points.D[0] + 0.5 || K[0] >= points.C[0] - 0.5) return null;
    return {
      facts: [['parallelogram', 'ABCD'], ['altitude', 'BH', 'AD'], ['altitude', 'BK', 'CD']],
      given: { AD: ad, CD: cd, BH: h },
      find: 'BK',
      answer: area / cd,
      figure: {
        points: { ...points, H: [points.B[0], 0], K },
        lines: ['ABCDA', 'BH', 'BK'],
        right: ['BHD', 'BKD'],
        names: { S: 'S(ABCD)' },
      },
      steps: [
        by('parallelogramArea', `S = AD · BH = ${ad} · ${h} = ${area}`),
        by('heightFromArea', `BK = S/CD = ${area}/${cd} = ${area / cd}`),
      ],
    };
  },

  rhombusSide: (rng) => {
    const [ao, bo, ab] = pick(PYTHAGOREAN, rng);
    return {
      facts: [['rhombus', 'ABCD'], ['diagonalsMeet', 'O']],
      given: { AB: ab, AO: ao },
      find: 'S',
      ask: ['areaRhombus', 'ABCD'],
      answer: 2 * ao * bo,
      figure: {
        points: { A: [-ao, 0], B: [0, bo], C: [ao, 0], D: [0, -bo], O: [0, 0] },
        lines: ['ABCDA', 'AOC', 'BOD'],
        right: ['BOC'],
        fill: 'S(ABCD)',
        names: { S: 'S(ABCD)' },
      },
      steps: [
        by('pythagoras', `BO² = ${ab}² − ${ao}² = ${bo * bo}`, `BO = ${bo}`),
        by('rhombusArea', `S = AC · BD/2 = ${2 * ao} · ${2 * bo}/2 = ${2 * ao * bo}`),
      ],
    };
  },

  rectangle: (rng) => {
    const [ab, ad, ac] = pick(PYTHAGOREAN, rng);
    return {
      facts: [['rectangle', 'ABCD']],
      given: { AC: ac, AB: ab },
      find: 'S',
      ask: ['areaRectangle', 'ABCD'],
      answer: ab * ad,
      figure: {
        points: { A: [0, 0], B: [0, ab], C: [ad, ab], D: [ad, 0] },
        lines: ['ABCDA', 'AC'],
        right: ['ADC', 'ABC'],
        fill: 'S(ABCD)',
        names: { S: 'S(ABCD)' },
      },
      steps: [
        by('pythagoras', `AD² = ${ac}² − ${ab}² = ${ad * ad}`, `AD = ${ad}`),
        by('rectangleArea', `S = AB · AD = ${ab} · ${ad} = ${ab * ad}`),
      ],
    };
  },

  trapezoidHeight: (rng) => {
    const [ad, bc, h] = [randomInt(rng, 8, 16), randomInt(rng, 3, 9), randomInt(rng, 3, 9)];
    if (bc > ad * 0.75 || (ad + bc) % 2 === 1 || h > ad * 0.8) return null;
    const area = ((ad + bc) / 2) * h;
    const shift = (ad - bc) * (0.2 + rng() * 0.5);
    return {
      facts: [
        ['trapezoid', 'ABCD', 'AD', 'BC'],
        ['altitude', 'BH', 'AD'],
      ],
      given: { AD: ad, BC: bc, 'S_{ABCD}': area },
      find: 'BH',
      answer: h,
      figure: {
        points: { ...trapezoid(ad, bc, h, shift), H: [shift, 0] },
        lines: ['ABCDA', 'BH'],
        right: ['BHD'],
        parallel: [['BC', 'AD']],
        names: { S: 'S(ABCD)' },
      },
      steps: [by('heightFromArea', `BH = 2S/(AD + BC) = 2 · ${area}/(${ad} + ${bc}) = ${h}`)],
    };
  },

  heron: (rng) => {
    const sides = pick(HERON, rng);
    const [ab, bc, ac] = mixed(sides, rng);
    const p = (ab + bc + ac) / 2;
    const area = heronArea(sides);
    if (!isWhole(p)) return null;
    return {
      facts: [['triangle', 'ABC']],
      given: { AB: ab, BC: bc, AC: ac },
      find: 'S',
      ask: ['areaTriangle', 'ABC'],
      answer: area,
      figure: { points: bySides(ab, bc, ac), lines: ['ABCA'], fill: 'S(ABC)', names: { S: 'S(ABC)', p: 'p(ABC)' } },
      steps: [
        by('semiperimeter', `p = (${ab} + ${bc} + ${ac})/2 = ${p}`),
        by('heron', `S = √{${p} · ${p - ab} · ${p - bc} · ${p - ac}} = √{${area * area}} = ${area}`),
      ],
    };
  },

  ring: (rng) => {
    const big = randomInt(rng, 4, 12);
    const small = randomInt(rng, Math.ceil(big * 0.35), Math.floor(big * 0.7));
    const answer = big * big - small * small;
    const tilt = randomInt(rng, -40, 40);
    return {
      facts: [['concentric', 'O']],
      given: { OA: big, OB: small },
      find: 'S',
      ask: ['areaRing'],
      answer: value(answer, { pi: true }),
      figure: {
        points: { O: [0, 0], A: polar(tilt, big), B: polar(tilt + 150, small) },
        lines: ['OA', 'OB'],
        circles: [
          { center: 'O', r: big },
          { center: 'O', r: small },
        ],
        fill: 'ring(O)',
        names: { S: 'ring(O)' },
      },
      steps: [by('ringArea', `S = π · ${big}² − π · ${small}² = ${answer}π`)],
    };
  },

  parallelogram30: (rng) => {
    const [ad, ab] = [randomInt(rng, 6, 16), 2 * randomInt(rng, 2, 6)];
    if (ab >= ad * 1.1) return null;
    const points = parallelogram(ad, ab, 30);
    return {
      facts: [['parallelogram', 'ABCD']],
      given: { AD: ad, AB: ab, '∠A': 30 },
      find: 'S',
      ask: ['areaParallelogram', 'ABCD'],
      answer: (ad * ab) / 2,
      figure: {
        points,
        lines: ['ABCDA'],
        fill: 'S(ABCD)',
        names: { S: 'S(ABCD)' },
        angles: { A: 'BAD' },
        extra: { points: { H: [points.B[0], 0] }, lines: ['BH'], right: ['BHD'] },
      },
      steps: [by('legOpposite30', `BH = AB/2 = ${ab / 2}`), by('parallelogramArea', `S = AD · BH = ${ad} · ${ab / 2} = ${(ad * ab) / 2}`)],
    };
  },
};

const hard: Templates = {
  isoscelesTrapezoid: (rng) => {
    const [part, h, side] = pick(PYTHAGOREAN, rng);
    const bc = randomInt(rng, 2, 12);
    const ad = bc + 2 * part;
    if (h > ad * 0.75) return null;
    return {
      facts: [['isoscelesTrapezoid', 'ABCD', 'AD', 'BC']],
      given: { AD: ad, BC: bc, AB: side },
      find: 'S',
      ask: ['areaTrapezoid', 'ABCD'],
      answer: ((ad + bc) / 2) * h,
      figure: {
        points: trapezoid(ad, bc, h, part),
        lines: ['ABCDA'],
        equal: [['AB', 'CD']],
        parallel: [['BC', 'AD']],
        fill: 'S(ABCD)',
        names: { S: 'S(ABCD)' },
        extra: { points: { H: [part, 0] }, lines: ['BH'], right: ['BHD'] },
      },
      steps: [
        by('trapezoidFoot', `AH = (${ad} − ${bc})/2 = ${part}`),
        by('pythagoras', `BH² = ${side}² − ${part}² = ${h * h}`, `BH = ${h}`),
        by('trapezoidArea', `S = (${ad} + ${bc})/2 · ${h} = ${((ad + bc) / 2) * h}`),
      ],
    };
  },

  perpendicularDiagonals: (rng) => {
    const [ad, bc] = [randomInt(rng, 8, 18), randomInt(rng, 3, 10)];
    if (bc > ad * 0.7 || (ad + bc) % 2 === 1) return null;
    const h = (ad + bc) / 2;
    const shift = (ad - bc) / 2;
    const points = trapezoid(ad, bc, h, shift);
    return {
      facts: [['isoscelesTrapezoid', 'ABCD', 'AD', 'BC'], 'AC ⊥ BD'],
      given: { AD: ad, BC: bc },
      find: 'S',
      ask: ['areaTrapezoid', 'ABCD'],
      answer: h * h,
      figure: {
        points: { ...points, O: [ad / 2, (ad / (ad + bc)) * h] },
        lines: ['ABCDA', 'AOC', 'BOD'],
        right: ['BOC'],
        equal: [['AB', 'CD']],
        parallel: [['BC', 'AD']],
        fill: 'S(ABCD)',
        names: { S: 'S(ABCD)' },
        extra: { points: { E: [ad + bc, 0], H: [shift + bc, 0] }, lines: ['CE', 'DE', 'CH'], right: ['CHE'] },
      },
      steps: [
        by(['shiftDiagonal', 'CE', 'BD'], `AE = AD + BC = ${ad + bc}`),
        by('isoscelesRightAltitude', `CH = AE/2 = ${h}`),
        by('trapezoidArea', `S = (${ad} + ${bc})/2 · ${h} = ${h * h}`),
      ],
    };
  },

  medianPart: (rng) => {
    const [p, q] = pick(
      [
        [1, 2],
        [2, 3],
        [1, 3],
        [3, 4],
        [3, 5],
        [2, 5],
      ] as const,
      rng,
    );
    const total = 2 * (p + q) * randomInt(rng, 2, 8);
    const sides = pick(HERON, rng);
    // Длины не даны: треугольник подгоняется под площадь.
    const k = Math.sqrt(total / heronArea(sides));
    const [ab, bc, ac] = mixed(sides, rng).map((s) => s * k) as unknown as [number, number, number];
    const { A, B, C } = bySides(ab, bc, ac);
    const M = middle(A, C);
    const K: P = [B[0] + ((M[0] - B[0]) * p) / (p + q), B[1] + ((M[1] - B[1]) * p) / (p + q)];
    const half = total / 2;
    const answer = (half * p) / (p + q);
    return {
      facts: [['triangle', 'ABC'], ['median', 'BM', 'AC'], ['pointOn', 'K', 'BM'], `BK : KM = ${p} : ${q}`],
      given: { 'S_{ABC}': total },
      find: 'S_{ABK}',
      ask: ['areaTriangle', 'ABK'],
      answer,
      figure: { points: { A, B, C, M, K }, lines: ['ABCMA', 'BKM', 'AK'], equal: [['AM', 'MC']], fill: 'S(ABK)' },
      steps: [
        by('medianHalvesArea', `S_{ABM} = ${total}/2 = ${half}`),
        by('sameHeight', `S_{ABK} = ${half} · ${p}/(${p} + ${q}) = ${answer}`),
      ],
    };
  },

  altitudeTwoWays: (rng) => {
    const sides = pick(HERON, rng);
    const [ab, bc, ac] = mixed(sides, rng);
    const p = (ab + bc + ac) / 2;
    const area = heronArea(sides);
    const h = value(2 * area, { d: ac });
    if (!isWhole(p) || h.d > 5) return null;
    const { A, B, C } = bySides(ab, bc, ac);
    return {
      facts: [
        ['triangle', 'ABC'],
        ['altitude', 'BH', 'AC'],
      ],
      given: { AB: ab, BC: bc, AC: ac },
      find: 'BH',
      answer: h,
      figure: { points: { A, B, C, H: [B[0], 0] }, lines: ['ABCA', 'BH'], right: ['BHC'], names: { S: 'S(ABC)', p: 'p(ABC)' } },
      steps: [
        by('semiperimeter', `p = (${ab} + ${bc} + ${ac})/2 = ${p}`),
        by('heron', `S = √{${p} · ${p - ab} · ${p - bc} · ${p - ac}} = ${area}`),
        by('heightFromArea', `BH = 2S/AC = 2 · ${area}/${ac} = ${valueText(h)}`),
      ],
    };
  },

  equilateral: (rng) => {
    const half = randomInt(rng, 2, 10);
    const side = 2 * half;
    const answer = value(half * half, { root: 3 });
    return {
      facts: [['equilateral', 'ABC']],
      given: { AB: side },
      find: 'S',
      ask: ['areaTriangle', 'ABC'],
      answer,
      figure: {
        points: { A: [0, 0], B: [half, side * sin(60)], C: [side, 0] },
        lines: ['ABCA'],
        equal: [['AB', 'BC', 'CA']],
        fill: 'S(ABC)',
        names: { S: 'S(ABC)' },
        extra: { points: { H: [half, 0] }, lines: ['BH'], right: ['BHC'] },
      },
      steps: [
        by('pythagoras', `BH² = ${side}² − ${half}² = ${3 * half * half}`, `BH = ${valueText(value(half, { root: 3 }))}`),
        by('triangleArea', `S = ${side} · ${valueText(value(half, { root: 3 }))}/2 = ${valueText(answer)}`),
      ],
    };
  },
};

export const AREA: Readonly<Record<TaskLevel, Templates>> = { easy, medium, hard };
