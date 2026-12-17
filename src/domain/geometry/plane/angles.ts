import { pick, randomInt } from '../../rng';
import type { TaskLevel } from '../../taskGame';
import { type Draft, type Templates, by } from '../draft';
import { type P, add, cos, foot, incenter, intersection, mul, polar, sin, sub, tan } from '../vec';
import { even } from './numbers';

// «Углы» (specs/018-school-geometry/research.md, R2).

/** A(0, 0), C(1, 0), B — по углам при основании. */
const byAngles = (a: number, c: number): { A: P; B: P; C: P } => ({
  A: [0, 0],
  B: polar(a, sin(c) / sin(a + c)),
  C: [1, 0],
});

const PARTS = [
  [2, 3, 4],
  [1, 2, 3],
  [3, 4, 5],
  [2, 3, 5],
  [4, 5, 6],
  [3, 5, 7],
  [2, 3, 7],
  [5, 6, 7],
  [1, 3, 5],
  [2, 5, 8],
] as const;

const easy: Templates = {
  adjacent: (rng) => {
    const a = pick([randomInt(rng, 25, 80), randomInt(rng, 100, 155)], rng);
    return {
      facts: [['adjacent', 'AOC', 'COB']],
      given: { '∠AOC': a },
      find: '∠COB',
      answer: 180 - a,
      figure: { points: { A: [-1, 0], O: [0, 0], B: [1, 0], C: polar(180 - a, 0.95) }, lines: ['AOB', 'OC'] },
      steps: [by('adjacentSum', `∠COB = 180° − ${a}° = ${180 - a}°`)],
    };
  },

  vertical: (rng) => {
    const a = pick([randomInt(rng, 30, 75), randomInt(rng, 105, 150)], rng);
    return {
      facts: [['linesCross', 'AB', 'CD', 'O'], `∠AOC + ∠BOD = ${2 * a}°`],
      given: {},
      find: '∠COB',
      answer: 180 - a,
      figure: {
        points: { A: [-1, 0], B: [1, 0], O: [0, 0], C: polar(180 - a), D: polar(-a) },
        lines: ['AOB', 'COD'],
        equalAngles: [['AOC', 'BOD']],
      },
      steps: [by('verticalEqual', `∠AOC = ${2 * a}°/2 = ${a}°`), by('adjacentSum', `∠COB = 180° − ${a}° = ${180 - a}°`)],
    };
  },

  thirdAngle: (rng) => {
    const [a, c] = [randomInt(rng, 35, 80), randomInt(rng, 35, 75)];
    const b = 180 - a - c;
    return {
      facts: [['triangle', 'ABC']],
      given: { '∠A': a, '∠C': c },
      find: '∠B',
      answer: b,
      figure: { points: byAngles(a, c), lines: ['ABCA'] },
      steps: [by('triangleSum', `∠B = 180° − ${a}° − ${c}° = ${b}°`)],
    };
  },

  exterior: (rng) => {
    const [a, c] = [randomInt(rng, 35, 75), randomInt(rng, 40, 80)];
    const b = 180 - a - c;
    return {
      facts: [
        ['triangle', 'ABC'],
        ['onExtension', 'D', 'AC', 'C'],
      ],
      given: { '∠A': a, '∠B': b },
      find: '∠BCD',
      answer: a + b,
      figure: { points: { ...byAngles(a, c), D: [1.5, 0] }, lines: ['ABCA', 'CD'] },
      steps: [by('exteriorAngle', `∠BCD = ∠A + ∠B = ${a}° + ${b}° = ${a + b}°`)],
    };
  },

  acute: (rng) => {
    const a = pick([randomInt(rng, 22, 43), randomInt(rng, 47, 68)], rng);
    return {
      facts: [['rightTriangle', 'ABC', 'C']],
      given: { '∠A': a },
      find: '∠B',
      answer: 90 - a,
      figure: { points: { A: [0, 0], C: [cos(a), 0], B: polar(a) }, lines: ['ABCA'], right: ['ACB'] },
      steps: [by('acuteSum', `∠B = 90° − ${a}° = ${90 - a}°`)],
    };
  },

  fourth: (rng) => {
    const [a, d] = [randomInt(rng, 60, 110), randomInt(rng, 65, 110)];
    const b = randomInt(rng, 75, 125);
    const c = 360 - a - b - d;
    const B = polar(a, 0.75);
    const C = intersection(B, add(B, polar(a - 180 + b)), [1, 0], add([1, 0], polar(180 - d)));
    return {
      facts: [['quadrilateral', 'ABCD']],
      given: { '∠A': a, '∠B': b, '∠D': d },
      find: '∠C',
      answer: c,
      figure: { points: { A: [0, 0], B, C, D: [1, 0] }, lines: ['ABCDA'] },
      steps: [by('quadrilateralSum', `∠C = 360° − ${a}° − ${b}° − ${d}° = ${c}°`)],
    };
  },

  parallels: (rng) => {
    const a = pick([randomInt(rng, 45, 80), randomInt(rng, 100, 135)], rng);
    const coInterior = rng() < 0.6;
    const N: P = [-1 / tan(a) / 2, -0.5];
    const M: P = mul(N, -1);
    const find = coInterior ? '∠CNM' : '∠DNM';
    const answer = coInterior ? 180 - a : a;
    const past = mul(sub(M, N), 0.35);
    return {
      facts: ['AB ∥ CD', ['secant', 'MN', 'AB', 'CD', 'M', 'N']],
      given: { '∠AMN': a },
      find,
      answer,
      figure: {
        points: { A: [-1.3, 0.5], B: [1.3, 0.5], C: [-1.3, -0.5], D: [1.3, -0.5], M, N, u: add(M, past), v: sub(N, past) },
        lines: ['AMB', 'CND', 'uMNv'],
        parallel: [['MB', 'ND']],
      },
      steps: [
        coInterior
          ? by('coInterior', `${find} = 180° − ${a}° = ${answer}°`)
          : by('alternate', `${find} = ∠AMN = ${a}°`),
      ],
    };
  },
};

const medium: Templates = {
  isosceles: (rng): Draft => {
    const a = pick([randomInt(rng, 32, 57), randomInt(rng, 63, 75)], rng);
    const b = 180 - 2 * a;
    const figure = { points: byAngles(a, a), lines: ['ABCA'], equal: [['AB', 'BC']] };
    const facts = [['isosceles', 'ABC', 'AB', 'BC']] as const;
    if (rng() < 0.5) {
      return {
        facts,
        given: { '∠B': b },
        find: '∠A',
        answer: a,
        figure,
        steps: [by('isoscelesAngles', '∠A = ∠C'), by('triangleSum', `∠A = (180° − ${b}°)/2 = ${a}°`)],
      };
    }
    return {
      facts,
      given: { '∠A': a },
      find: '∠B',
      answer: b,
      figure,
      steps: [by('isoscelesAngles', `∠C = ∠A = ${a}°`), by('triangleSum', `∠B = 180° − ${a}° − ${a}° = ${b}°`)],
    };
  },

  bisector: (rng) => {
    const a = randomInt(rng, 40, 75);
    const c = even(randomInt(rng, 56, 92));
    const b = 180 - a - c;
    const { A, B, C } = byAngles(a, c);
    const D = intersection(C, add(C, polar(180 - c / 2)), A, B);
    const answer = 180 - a - c / 2;
    return {
      facts: [
        ['triangle', 'ABC'],
        ['bisector', 'CD', 'ACB'],
      ],
      given: { '∠A': a, '∠B': b },
      find: '∠ADC',
      answer,
      figure: { points: { A, B, C, D }, lines: ['ABCA', 'CD'], equalAngles: [['ACD', 'DCB']], angles: { C: 'ACB' } },
      steps: [
        by('triangleSum', `∠C = 180° − ${a}° − ${b}° = ${c}°`),
        by('bisectorHalves', `∠ACD = ${c}°/2 = ${c / 2}°`),
        by('triangleSum', `∠ADC = 180° − ${a}° − ${c / 2}° = ${answer}°`),
      ],
    };
  },

  ratio: (rng) => {
    const parts = pick(PARTS, rng);
    const total = parts[0] + parts[1] + parts[2];
    const x = 180 / total;
    const [p, q, r]: readonly number[] = rng() < 0.5 ? parts : [parts[1], parts[2], parts[0]];
    const [vertex, part] = pick([['A', p!], ['B', q!], ['C', r!]] as const, rng);
    return {
      facts: [['triangle', 'ABC'], `∠A : ∠B : ∠C = ${p} : ${q} : ${r}`],
      given: {},
      find: `∠${vertex}`,
      answer: part * x,
      figure: { points: byAngles(p! * x, r! * x), lines: ['ABCA'], names: { x } },
      steps: [
        by('ratioParts', `${p}x + ${q}x + ${r}x = 180°`, `x = 180°/${total} = ${x}°`),
        by('angleParts', `∠${vertex} = ${part} · ${x}° = ${part * x}°`),
      ],
    };
  },

  polygon: (rng) => {
    const n = pick([5, 6, 8, 9, 10, 12], rng);
    const total = (n - 2) * 180;
    const shift = -90 - 180 / n;
    const names = ['A', 'B', 'C', ...'defghijkl'].slice(0, n);
    const points = Object.fromEntries(names.map((name, i) => [name, polar(shift - (360 / n) * i)]));
    return {
      facts: [['regularPolygon', String(n)]],
      given: {},
      find: '∠ABC',
      answer: total / n,
      figure: { points, lines: [[...names, 'A'].join('')] },
      steps: [by(['polygonSum', String(n)], `(${n} − 2) · 180° = ${total}°`), by('equalAnglesOf', `∠ABC = ${total}°/${n} = ${total / n}°`)],
    };
  },

  parallelogram: (rng) => {
    const a = even(pick([randomInt(rng, 56, 86), randomInt(rng, 94, 124)], rng));
    const b = 180 - a;
    const B = polar(a, 1);
    const K: P = [B[0] + 1, B[1]];
    return {
      facts: [
        ['parallelogram', 'ABCD'],
        ['bisector', 'AK', 'BAD'],
        ['pointOn', 'K', 'BC'],
      ],
      given: { '∠B': b },
      find: '∠AKC',
      answer: 180 - a / 2,
      figure: {
        points: { A: [0, 0], B, K, C: [B[0] + 1.5, B[1]], D: [1.5, 0] },
        lines: ['ABKCDA', 'AK'],
        equalAngles: [['BAK', 'KAD']],
        parallel: [['KC', 'AD']],
        angles: { B: 'ABC' },
      },
      steps: [
        by('neighbourAngles', `∠BAD = 180° − ${b}° = ${a}°`),
        by('bisectorHalves', `∠KAD = ${a}°/2 = ${a / 2}°`),
        by('coInterior', `∠AKC = 180° − ${a / 2}° = ${180 - a / 2}°`),
      ],
    };
  },
};

const hard: Templates = {
  zigzag: (rng) => {
    const [a, c] = [randomInt(rng, 30, 65), randomInt(rng, 30, 65)];
    const u = 0.35 + rng() * 0.3;
    const E: P = [0, 0];
    const [B, D]: [P, P] = [polar(a, u / sin(a)), polar(-c, (1 - u) / sin(c))];
    const left = -0.7;
    return {
      facts: ['AB ∥ CD'],
      given: { '∠ABE': a, '∠CDE': c },
      find: '∠BED',
      answer: a + c,
      figure: {
        points: { A: [left, B[1]], B, C: [left, D[1]], D, E },
        lines: ['AB', 'CD', 'BED'],
        parallel: [['AB', 'CD']],
        extra: { points: { F: [Math.max(B[0], D[0]) + 0.35, 0] }, lines: ['EF'], equalAngles: [] },
      },
      steps: [
        by(['parallelThrough', 'E', 'EF'], 'EF ∥ AB'),
        by('alternate', `∠BEF = ∠ABE = ${a}°`, `∠FED = ∠CDE = ${c}°`),
        by('angleParts', `∠BED = ${a}° + ${c}° = ${a + c}°`),
      ],
    };
  },

  betweenBisectors: (rng) => {
    const a = even(randomInt(rng, 48, 84));
    const c = even(randomInt(rng, 46, 84));
    const b = 180 - a - c;
    const { A, B, C } = byAngles(a, c);
    const I = incenter(A, B, C);
    const half = (a + c) / 2;
    return {
      facts: [
        ['triangle', 'ABC'],
        ['bisectorsMeet', 'A', 'C', 'K'],
      ],
      given: { '∠B': b },
      find: '∠AKC',
      answer: 180 - half,
      figure: {
        points: { A, B, C, K: I },
        lines: ['ABCA', 'AKC'],
        equalAngles: [
          ['BAK', 'KAC'],
          ['BCK', 'KCA'],
        ],
        angles: { A: 'BAC', C: 'BCA' },
      },
      steps: [
        by('triangleSum', `∠A + ∠C = 180° − ${b}° = ${a + c}°`),
        by('bisectorHalves', `∠KAC + ∠KCA = ${a + c}°/2 = ${half}°`),
        by('triangleSum', `∠AKC = 180° − ${half}° = ${180 - half}°`),
      ],
    };
  },

  betweenAltitudes: (rng) => {
    const [a, c] = [randomInt(rng, 50, 74), randomInt(rng, 50, 70)];
    const b = 180 - a - c;
    const { A, B, C } = byAngles(a, c);
    const [K, M] = [foot(A, B, C), foot(C, A, B)];
    const H = intersection(A, K, C, M);
    return {
      facts: [
        ['triangle', 'ABC'],
        ['altitudesMeet', 'AK', 'CM', 'H'],
      ],
      given: { '∠B': b },
      find: '∠AHC',
      answer: 180 - b,
      figure: { points: { A, B, C, K, M, H }, lines: ['ABCA', 'AK', 'CM'], right: ['AKC', 'CMA'], angles: { B: 'ABC' } },
      steps: [
        by('quadrilateralSum', `∠KHM = 360° − 90° − 90° − ${b}° = ${180 - b}°`),
        by('verticalEqual', `∠AHC = ∠KHM = ${180 - b}°`),
      ],
    };
  },

  isoscelesSplit: (rng) => {
    const a = randomInt(rng, 26, 46);
    const b = 180 - 2 * a;
    const { A, B, C } = byAngles(a, a);
    const D: P = [1 / (4 * cos(a) * cos(a)), 0];
    return {
      facts: [
        ['isosceles', 'ABC', 'AB', 'BC'],
        ['pointOn', 'D', 'AC'],
        'AD = BD',
      ],
      given: { '∠ABC': b },
      find: '∠DBC',
      answer: b - a,
      figure: {
        points: { A, B, C, D },
        lines: ['ABCDA', 'BD'],
        equal: [
          ['AB', 'BC'],
          ['AD', 'BD'],
        ],
        angles: { A: 'BAC' },
      },
      steps: [
        by('isoscelesAngles', `∠A = (180° − ${b}°)/2 = ${a}°`),
        by('isoscelesAngles', `∠ABD = ∠A = ${a}°`),
        by('angleDifference', `∠DBC = ${b}° − ${a}° = ${b - a}°`),
      ],
    };
  },

  altitudeAndBisector: (rng) => {
    const c = randomInt(rng, 24, 34);
    const a = c + even(randomInt(rng, 36, 52));
    const b = 180 - a - c;
    const { A, B, C } = byAngles(a, c);
    const [H, L] = [foot(B, A, C), intersection(B, add(B, polar(a - 180 + b / 2)), A, C)];
    return {
      facts: [
        ['triangle', 'ABC'],
        ['altitude', 'BH', 'AC'],
        ['bisector', 'BL', 'ABC'],
      ],
      given: { '∠A': a, '∠C': c },
      find: '∠HBL',
      answer: (a - c) / 2,
      figure: { points: { A, B, C, H, L }, lines: ['ABCA', 'BH', 'BL'], right: ['BHC'], angles: { A: 'BAC', C: 'BCA', B: 'ABC' } },
      steps: [
        by('triangleSum', `∠B = 180° − ${a}° − ${c}° = ${b}°`),
        by('bisectorHalves', `∠ABL = ${b}°/2 = ${b / 2}°`),
        by('acuteSum', `∠ABH = 90° − ${a}° = ${90 - a}°`),
        by('angleDifference', `∠HBL = ${b / 2}° − ${90 - a}° = ${b / 2 - 90 + a}°`),
      ],
    };
  },
};

export const ANGLES: Readonly<Record<TaskLevel, Templates>> = { easy, medium, hard };
