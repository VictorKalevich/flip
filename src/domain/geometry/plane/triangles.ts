import { pick, randomInt } from '../../rng';
import type { TaskLevel } from '../../taskGame';
import { type Draft, type Templates, by } from '../draft';
import { rootOf, value, valueText } from '../value';
import { type P, between, cos, middle, sin } from '../vec';
import { COMMON_LEG, PYTHAGOREAN, SCALENE, bySides, isWhole, rightAtC } from './numbers';

// «Треугольники» (specs/018-school-geometry/research.md, R2).

/** Синусы и косинусы, при которых стороны целые. */
const FRACTIONS = [
  [3, 5],
  [4, 5],
  [1, 2],
  [2, 3],
  [3, 4],
  [2, 5],
] as const;

const right = (ac: number, bc: number) => ({ points: rightAtC(ac, bc), lines: ['ABCA'], right: ['ACB'] });
const RIGHT_FACT = ['rightTriangle', 'ABC', 'C'] as const;

/** Стороны и медиана к третьей: [ab, bc, ac, bm]. */
const MEDIANS = (() => {
  const out: Array<readonly [number, number, number, number]> = [];
  for (let ab = 5; ab <= 20; ab++)
    for (let bc = ab + 1; bc <= 20; bc++)
      for (let ac = bc - ab + 2; ac < Math.min(ab + bc - 1, 24); ac += 1) {
        const bm = Math.sqrt((2 * ab * ab + 2 * bc * bc - ac * ac) / 4);
        if (isWhole(bm) && Math.abs(ab * ab + bc * bc - ac * ac) > 0.5 && ac >= 6 && bm >= 4) out.push([ab, bc, ac, bm]);
      }
  return out;
})();

const easy: Templates = {
  hypotenuse: (rng) => {
    const [a, b, c] = pick(PYTHAGOREAN, rng);
    return {
      facts: [RIGHT_FACT],
      given: { AC: a, BC: b },
      find: 'AB',
      answer: c,
      figure: right(a, b),
      steps: [by('pythagoras', `AB² = AC² + BC² = ${a}² + ${b}² = ${c * c}`, `AB = √{${c * c}} = ${c}`)],
    };
  },

  leg: (rng) => {
    const [a, b, c] = pick(PYTHAGOREAN, rng);
    return {
      facts: [RIGHT_FACT],
      given: { AB: c, AC: a },
      find: 'BC',
      answer: b,
      figure: right(a, b),
      steps: [by('pythagoras', `BC² = AB² − AC² = ${c}² − ${a}² = ${b * b}`, `BC = √{${b * b}} = ${b}`)],
    };
  },

  legOpposite30: (rng): Draft => {
    const bc = randomInt(rng, 3, 15);
    const figure = right(2 * bc * cos(30), bc);
    if (rng() < 0.5) {
      return {
        facts: [RIGHT_FACT],
        given: { '∠A': 30, AB: 2 * bc },
        find: 'BC',
        answer: bc,
        figure,
        steps: [by('legOpposite30', `BC = AB/2 = ${2 * bc}/2 = ${bc}`)],
      };
    }
    return {
      facts: [RIGHT_FACT],
      given: { '∠A': 30, BC: bc },
      find: 'AB',
      answer: 2 * bc,
      figure,
      steps: [by('legOpposite30', `AB = 2 · BC = 2 · ${bc} = ${2 * bc}`)],
    };
  },

  midline: (rng): Draft => {
    const mn = randomInt(rng, 4, 14);
    const { A, B, C } = bySides(2 * mn * (0.75 + rng() * 0.3), 2 * mn * (0.75 + rng() * 0.3), 2 * mn);
    const figure = {
      points: { A, B, C, M: middle(A, B), N: middle(B, C) },
      lines: ['ABCA', 'MN'],
      equal: [
        ['AM', 'MB'],
        ['BN', 'NC'],
      ],
    };
    const facts = [['triangle', 'ABC'] as const, ['midline', 'MN', 'ABC'] as const];
    if (rng() < 0.5) {
      return { facts, given: { AC: 2 * mn }, find: 'MN', answer: mn, figure, steps: [by('midlineHalf', `MN = AC/2 = ${2 * mn}/2 = ${mn}`)] };
    }
    return { facts, given: { MN: mn }, find: 'AC', answer: 2 * mn, figure, steps: [by('midlineHalf', `AC = 2 · MN = 2 · ${mn} = ${2 * mn}`)] };
  },

  byRatio: (rng): Draft => {
    const [p, q] = pick(FRACTIONS, rng);
    const k = randomInt(rng, 2, 6);
    const [ab, side] = [q * k, p * k];
    const other = Math.sqrt(ab * ab - side * side);
    if (rng() < 0.5) {
      return {
        facts: [RIGHT_FACT],
        given: { AB: ab, 'sin A': value(p, { d: q }) },
        find: 'BC',
        answer: side,
        figure: right(other, side),
        steps: [by('sineDefinition', `BC = AB · sin A = ${ab} · ${p}/${q} = ${side}`)],
      };
    }
    return {
      facts: [RIGHT_FACT],
      given: { AB: ab, 'cos A': value(p, { d: q }) },
      find: 'AC',
      answer: side,
      figure: right(side, other),
      steps: [by('cosineDefinition', `AC = AB · cos A = ${ab} · ${p}/${q} = ${side}`)],
    };
  },
};

const medium: Templates = {
  isoscelesAltitude: (rng) => {
    const [half, h, side] = pick(PYTHAGOREAN, rng);
    const points = { ...bySides(side, side, 2 * half), H: [half, 0] as P };
    const base = { points, lines: ['ABCA', 'BH'], right: ['BHC'], equal: [['AB', 'BC']] };
    return {
      facts: [
        ['isosceles', 'ABC', 'AB', 'BC'],
        ['altitude', 'BH', 'AC'],
      ],
      given: { AB: side, AC: 2 * half },
      find: 'BH',
      answer: h,
      figure: base,
      steps: [
        by('altitudeIsMedian', `AH = AC/2 = ${2 * half}/2 = ${half}`),
        by('pythagoras', `BH² = AB² − AH² = ${side}² − ${half}² = ${h * h}`, `BH = √{${h * h}} = ${h}`),
      ],
    };
  },

  medianToHypotenuse: (rng) => {
    const [a, b, c] = pick(
      PYTHAGOREAN.filter((s) => s[2] % 2 === 0),
      rng,
    );
    const { A, B, C } = rightAtC(a, b);
    return {
      facts: [RIGHT_FACT, ['median', 'CM', 'AB']],
      given: { AC: a, BC: b },
      find: 'CM',
      answer: c / 2,
      figure: { points: { A, B, C, M: middle(A, B) }, lines: ['ABCA', 'CM'], right: ['ACB'], equal: [['AM', 'MB']] },
      steps: [
        by('pythagoras', `AB² = ${a}² + ${b}² = ${c * c}`, `AB = √{${c * c}} = ${c}`),
        by('medianToHypotenuse', `CM = AB/2 = ${c}/2 = ${c / 2}`),
      ],
    };
  },

  byTangent: (rng) => {
    const [p, q, r] = pick([[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17]] as const, rng);
    const k = randomInt(rng, 1, p + q > 10 ? 3 : 7);
    const [ac, bc, ab] = [q * k, p * k, r * k];
    return {
      facts: [RIGHT_FACT],
      given: { AC: ac, 'tan A': value(p, { d: q }) },
      find: 'AB',
      answer: ab,
      figure: right(ac, bc),
      steps: [
        by('tangentDefinition', `BC = AC · tan A = ${ac} · ${p}/${q} = ${bc}`),
        by('pythagoras', `AB² = ${ac}² + ${bc}² = ${ab * ab}`, `AB = √{${ab * ab}} = ${ab}`),
      ],
    };
  },

  midlinesPerimeter: (rng) => {
    const [km, mn, kn] = pick(SCALENE, rng);
    const [ab, bc, ac] = [2 * mn, 2 * kn, 2 * km];
    const { A, B, C } = bySides(ab, bc, ac);
    const total = km + mn + kn;
    return {
      facts: [
        ['triangle', 'ABC'],
        ['midpoint', 'K', 'AB'],
        ['midpoint', 'M', 'BC'],
        ['midpoint', 'N', 'AC'],
      ],
      given: { AB: ab, BC: bc, AC: ac },
      find: 'P',
      ask: ['perimeter', 'KMN'],
      answer: total,
      figure: {
        points: { A, B, C, K: middle(A, B), M: middle(B, C), N: middle(A, C) },
        lines: ['ABCA', 'KMNK'],
        names: { P: 'P(KMN)' },
        fill: 'S(KMN)',
      },
      steps: [
        by('midlinesHalf', `KM = AC/2 = ${km}`, `MN = AB/2 = ${mn}`, `KN = BC/2 = ${kn}`),
        by('sumOfParts', `P = ${km} + ${mn} + ${kn} = ${total}`),
      ],
    };
  },

  commonAltitude: (rng) => {
    const { ab, bh, bc, ah, hc } = pick(COMMON_LEG, rng);
    return {
      facts: [
        ['triangle', 'ABC'],
        ['altitude', 'BH', 'AC'],
      ],
      given: { AB: ab, BH: bh, BC: bc },
      find: 'AC',
      answer: ah + hc,
      figure: { points: { ...bySides(ab, bc, ah + hc), H: [ah, 0] }, lines: ['ABCA', 'BH'], right: ['BHC'] },
      steps: [
        by('pythagoras', `AH² = ${ab}² − ${bh}² = ${ah * ah}`, `AH = ${ah}`),
        by('pythagoras', `HC² = ${bc}² − ${bh}² = ${hc * hc}`, `HC = ${hc}`),
        by('sumOfParts', `AC = ${ah} + ${hc} = ${ah + hc}`),
      ],
    };
  },
};

const hard: Templates = {
  altitudeToHypotenuse: (rng) => {
    const [a, b, c] = pick(
      PYTHAGOREAN.filter((s) => isWhole((s[0] * s[1]) / s[2])),
      rng,
    );
    const h = (a * b) / c;
    const { A, B, C } = rightAtC(a, b);
    return {
      facts: [RIGHT_FACT, ['altitude', 'CH', 'AB']],
      given: { AC: a, BC: b },
      find: 'CH',
      answer: h,
      figure: {
        points: { A, B, C, H: between(A, B, (a * a) / (c * c)) },
        lines: ['ABCA', 'CH'],
        right: ['ACB', 'CHB'],
        names: { S: 'S(ABC)' },
      },
      steps: [
        by('pythagoras', `AB² = ${a}² + ${b}² = ${c * c}`, `AB = ${c}`),
        by('rightTriangleArea', `S = AC · BC/2 = ${a} · ${b}/2 = ${(a * b) / 2}`),
        by('areaTwoWays', `S = AB · CH/2`, `CH = 2 · ${(a * b) / 2}/${c} = ${h}`),
      ],
    };
  },

  altitudeByThreeSides: (rng) => {
    const { ab, bh, bc, ah, hc } = pick(COMMON_LEG, rng);
    const ac = ah + hc;
    return {
      facts: [
        ['triangle', 'ABC'],
        ['altitude', 'BH', 'AC'],
      ],
      given: { AB: ab, BC: bc, AC: ac },
      find: 'BH',
      answer: bh,
      figure: {
        points: { ...bySides(ab, bc, ac), H: [ah, 0] },
        lines: ['ABCA', 'BH'],
        right: ['BHC'],
        names: { x: 'AH' },
      },
      steps: [
        by(['commonAltitude', 'AH'], `${ab}² − x² = ${bc}² − (${ac} − x)²`),
        by('solveX', `2 · ${ac}x = ${ab}² + ${ac}² − ${bc}² = ${2 * ac * ah}`, `x = ${ah}`),
        by('pythagoras', `BH² = ${ab}² − ${ah}² = ${bh * bh}`, `BH = √{${bh * bh}} = ${bh}`),
      ],
    };
  },

  median: (rng) => {
    const [ab, bc, ac, bm] = pick(MEDIANS, rng);
    const { A, B, C } = bySides(ab, bc, ac);
    const M = middle(A, C);
    return {
      facts: [
        ['triangle', 'ABC'],
        ['median', 'BM', 'AC'],
      ],
      given: { AB: ab, BC: bc, AC: ac },
      find: 'BM',
      answer: bm,
      figure: {
        points: { A, B, C, M },
        lines: ['ABCA', 'BM'],
        equal: [['AM', 'MC']],
      },
      steps: [
        by('medianFormula', `BM² = (2 · ${ab}² + 2 · ${bc}² − ${ac}²)/4 = ${4 * bm * bm}/4 = ${bm * bm}`, `BM = √{${bm * bm}} = ${bm}`),
      ],
    };
  },

  isosceles120: (rng) => {
    const half = randomInt(rng, 2, 10);
    const side = 2 * half;
    const answer = value(side, { root: 3 });
    return {
      facts: [['isosceles', 'ABC', 'AB', 'BC']],
      given: { AB: side, '∠B': 120 },
      find: 'AC',
      answer,
      figure: {
        points: { A: [0, 0], B: [side * cos(30), side * sin(30)], C: [2 * side * cos(30), 0] },
        lines: ['ABCA'],
        equal: [['AB', 'BC']],
        extra: { points: { H: [side * cos(30), 0] }, lines: ['BH'], right: ['BHC'] },
      },
      steps: [
        by('isoscelesAngles', `∠A = (180° − 120°)/2 = 30°`),
        by('legOpposite30', `BH = AB/2 = ${half}`),
        by('pythagoras', `AH² = ${side}² − ${half}² = ${3 * half * half}`, `AH = ${valueText(value(half, { root: 3 }))}`),
        by('altitudeIsMedian', `AC = 2 · AH = ${valueText(answer)}`),
      ],
    };
  },

  equilateralAltitude: (rng) => {
    const half = randomInt(rng, 2, 12);
    const side = 2 * half;
    const answer = value(half, { root: 3 });
    return {
      facts: [
        ['equilateral', 'ABC'],
        ['altitude', 'BH', 'AC'],
      ],
      given: { AB: side },
      find: 'BH',
      answer,
      figure: {
        points: { A: [0, 0], B: [half, side * sin(60)], C: [side, 0], H: [half, 0] },
        lines: ['ABCA', 'BH'],
        right: ['BHC'],
        equal: [['AB', 'BC']],
      },
      steps: [
        by('altitudeIsMedian', `AH = ${side}/2 = ${half}`),
        by('pythagoras', `BH² = ${side}² − ${half}² = ${3 * half * half}`, `BH = ${valueText(rootOf(3 * half * half))}`),
      ],
    };
  },
};

export const TRIANGLES: Readonly<Record<TaskLevel, Templates>> = { easy, medium, hard };
