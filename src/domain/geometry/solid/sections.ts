import { pick, randomInt } from '../../rng';
import type { TaskLevel } from '../../taskGame';
import { type Templates, by } from '../draft';
import { PYTHAGOREAN } from '../plane/numbers';
import type { Solid } from '../solid';
import { value, valueText } from '../value';
import { type P3, between3, middle3 } from '../vec3';
import { box, pyramid4, section } from './shapes';

// «Сечения» (specs/019-solid-geometry/spec.md, FR-002): многогранник плоскостью и тела вращения.

const BOX = 'ABCDA₁B₁C₁D₁';
const pi = (n: number) => value(n, { pi: true });

/** Точки сечения с именами по порядку обхода. */
const named = (names: readonly string[], points: readonly P3[]): Record<string, P3> =>
  Object.fromEntries(points.map((p, i) => [names[i]!, p]));

const easy: Templates = {
  cylinderAxial: (rng) => {
    const [r, h] = [randomInt(rng, 2, 8), randomInt(rng, 2, 12)];
    if (h < r || h > r * 3) return null;
    return {
      facts: [['cylinder', 'O', 'O₁'], ['axialSection', 'ABB₁A₁']],
      given: { OA: r, 'OO₁': h },
      find: 'S',
      ask: ['areaSection'],
      answer: 2 * r * h,
      figure: { points: {} },
      solid: {
        points: { O: [0, 0, 0], 'O₁': [0, 0, h], A: [0, -r, 0], B: [0, r, 0], 'A₁': [0, -r, h], 'B₁': [0, r, h] },
        bodies: [{ kind: 'cylinder', base: 'O', top: 'O₁', r }],
        lines: ['ABB₁A₁A', 'OO₁'],
        fill: 'ABB₁A₁',
        names: { S: 'S(ABB₁A₁)' },
      },
      steps: [by('diameter3', `AB = 2 · OA = ${2 * r}`), by('rectangleArea', `S = AB · AA₁ = ${2 * r} · ${h} = ${2 * r * h}`)],
    };
  },

  coneAxial: (rng) => {
    const [r, h] = [randomInt(rng, 2, 8), randomInt(rng, 2, 12)];
    if (h < r || h > r * 3) return null;
    return {
      facts: [['cone', 'S', 'O'], ['axialSection', 'SAB']],
      given: { OA: r, SO: h },
      find: 'S',
      ask: ['areaSection'],
      answer: r * h,
      figure: { points: {} },
      solid: {
        points: { O: [0, 0, 0], S: [0, 0, h], A: [0, -r, 0], B: [0, r, 0] },
        bodies: [{ kind: 'cone', base: 'O', top: 'S', r }],
        lines: ['SABS', 'SO'],
        right: ['SOB'],
        fill: 'SAB',
        names: { S: 'S(SAB)' },
      },
      steps: [by('diameter3', `AB = 2 · OA = ${2 * r}`), by('triangleArea', `S = AB · SO/2 = ${2 * r} · ${h}/2 = ${r * h}`)],
    };
  },

  middleSquare: (rng) => {
    const a = randomInt(rng, 2, 10);
    const cube = box(a, a, a);
    const p = cube.points;
    const points = { M: middle3(p.A!, p['A₁']!), N: middle3(p.B!, p['B₁']!), K: middle3(p.C!, p['C₁']!), L: middle3(p.D!, p['D₁']!) };
    return {
      facts: [['cube', BOX], ['midpoints', 'MAA₁', 'NBB₁', 'KCC₁', 'LDD₁']],
      given: { AD: a },
      find: 'S',
      ask: ['areaSection'],
      answer: a * a,
      figure: { points: {} },
      solid: { ...cube, points: { ...p, ...points }, lines: ['MNKLM'], fill: 'MNKL', names: { S: 'S(MNKL)' } },
      steps: [by('parallelSection', `ML = AD = ${a}`), by('squareArea', `S = ML² = ${a * a}`)],
    };
  },
};

const medium: Templates = {
  diagonalSection: (rng) => {
    const [a, b, d] = pick(
      PYTHAGOREAN.filter(([x, y]) => y >= 0.6 * x && y <= 1.8 * x && x + y <= 30),
      rng,
    );
    const c = randomInt(rng, Math.ceil(d * 0.5), Math.ceil(d * 1.2));
    return {
      facts: [['box', BOX]],
      given: { AD: a, AB: b, 'AA₁': c },
      find: 'S',
      ask: ['areaQuadrilateral', 'ACC₁A₁'],
      answer: d * c,
      figure: { points: {} },
      solid: { ...box(a, b, c), lines: ['ACC₁A₁A'], fill: 'ACC₁A₁', names: { S: 'S(ACC₁A₁)' } },
      steps: [
        by('pythagoras', `AC² = AD² + AB² = ${a}² + ${b}² = ${d * d}`, `AC = ${d}`),
        by('rectangleArea', `S = AC · AA₁ = ${d} · ${c} = ${d * c}`),
      ],
    };
  },

  sphereSection: (rng) => {
    const [rho, d, r] = pick(
      PYTHAGOREAN.filter(([x, y]) => y <= x * 1.2 && y >= x * 0.35),
      rng,
    );
    const solid: Solid = {
      points: { O: [0, 0, 0], 'O₁': [0, 0, d], K: [0, -rho, d] },
      bodies: [
        { kind: 'sphere', center: 'O', r },
        { kind: 'section', center: 'O₁', r: rho, sphere: 'O' },
      ],
      lines: ['OO₁', 'O₁K', 'OK'],
      right: ['OO₁K'],
      names: { S: Math.PI * rho * rho },
    };
    return {
      facts: [['sphere', 'O'], ['sphereSection', 'O₁', 'K'], ['onRim', 'O', 'K']],
      given: { OK: r, 'OO₁': d },
      find: 'S',
      ask: ['areaSection'],
      answer: pi(rho * rho),
      figure: { points: {} },
      solid,
      steps: [
        by('pythagoras', `O₁K² = OK² − OO₁² = ${r}² − ${d}² = ${rho * rho}`),
        by('circleArea', `S = π · O₁K² = ${rho * rho}π`),
      ],
    };
  },

  pyramidMiddle: (rng) => {
    const half = randomInt(rng, 1, 6);
    const a = 2 * half;
    const h = randomInt(rng, Math.ceil(a * 0.7), Math.ceil(a * 1.6));
    const shape = pyramid4(a, h);
    const p = shape.points;
    const mid = (x: string) => middle3(p.S!, p[x]!);
    return {
      facts: [['regularPyramid', 'SABCD'], ['midpoints', 'KSA', 'LSB', 'MSC', 'NSD']],
      given: { AD: a },
      find: 'S',
      ask: ['areaSection'],
      answer: half * half,
      figure: { points: {} },
      solid: {
        ...shape,
        points: { ...p, K: mid('A'), L: mid('B'), M: mid('C'), N: mid('D') },
        lines: ['KLMNK'],
        fill: 'KLMN',
        names: { S: 'S(KLMN)' },
      },
      steps: [by('midlineHalf', `KN = AD/2 = ${half}`), by('squareArea', `S = KN² = ${half * half}`)],
    };
  },
};

const hard: Templates = {
  cubeTriangle: (rng) => {
    const half = randomInt(rng, 1, 12);
    const a = 2 * half;
    const answer = value(2 * half * half, { root: 3 });
    const side = valueText(value(a, { root: 2 }));
    return {
      facts: [['cube', BOX]],
      given: { AD: a },
      find: 'S',
      ask: ['areaTriangle', 'A₁BD'],
      answer,
      figure: { points: {} },
      solid: { ...box(a, a, a), lines: ['A₁BDA₁'], fill: 'A₁BD', names: { S: 'S(A₁BD)' } },
      steps: [
        by('faceDiagonals', `A₁B = BD = A₁D = ${side}`),
        by('equilateralArea', `S = (${side})² · √{3}/4 = ${valueText(answer)}`),
      ],
    };
  },

  hexagon: (rng) => {
    const half = randomInt(rng, 1, 8);
    const a = 2 * half;
    const cube = box(a, a, a);
    const p = cube.points;
    const [K, L, M] = [middle3(p.A!, p.B!), middle3(p.B!, p['B₁']!), middle3(p['B₁']!, p['C₁']!)];
    const polygon = section(cube, K, L, M);
    const names = ['K', 'L', 'M', 'N', 'R', 'T'];
    // Обход начинается с K: так буквы идут по порядку.
    const start = polygon.findIndex((x) => Math.hypot(x[0] - K[0], x[1] - K[1], x[2] - K[2]) < 1e-9);
    const ordered = [...polygon.slice(start), ...polygon.slice(0, start)];
    const second = Math.hypot(...ordered[1]!.map((x, i) => x - L[i]!)) < 1e-9 ? ordered : [ordered[0]!, ...ordered.slice(1).reverse()];
    const side = by('regularHexagon', `KL = √{${half}² + ${half}²} = ${valueText(value(half, { root: 2 }))}`);
    const base = {
      facts: [['cube', BOX] as const, ['midpoints', 'KAB', 'LBB₁', 'MB₁C₁'] as const, ['sectionThrough', 'K', 'L', 'M'] as const],
      given: { AD: a },
      figure: { points: {} },
    };
    const solid = {
      ...cube,
      points: { ...p, ...named(names, second) },
      lines: ['KLMNRTK'],
      fill: 'KLMNRT',
      names: { P: 'P(KLMNRT)', S: 'S(KLMNRT)' },
    };
    if (rng() < 0.5) {
      const answer = value(3 * a, { root: 2 });
      return { ...base, find: 'P', ask: ['perimeterSection'], answer, solid, steps: [side, by('sumOfParts', `P = 6 · KL = ${valueText(answer)}`)] };
    }
    const answer = value(3 * half * half, { root: 3 });
    return {
      ...base,
      find: 'S',
      ask: ['areaSection'],
      answer,
      solid,
      steps: [side, by('hexagonArea', `S = 6 · KL² · √{3}/4 = ${valueText(answer)}`)],
    };
  },

  pyramidThird: (rng) => {
    const k = randomInt(rng, 1, 8);
    const a = 3 * k;
    const h = randomInt(rng, Math.ceil(a * 0.8), Math.ceil(a * 1.5));
    const shape = pyramid4(a, h);
    const p = shape.points;
    const cut = (x: string) => between3(p.S!, p[x]!, 2 / 3);
    return {
      facts: [['regularPyramid', 'SABCD'], ['parallelSection', 'KLMN'], 'SK : KA = 2 : 1'],
      given: { AD: a },
      find: 'S',
      ask: ['areaSection'],
      answer: 4 * k * k,
      figure: { points: {} },
      solid: {
        ...shape,
        points: { ...p, K: cut('A'), L: cut('B'), M: cut('C'), N: cut('D') },
        lines: ['KLMNK'],
        fill: 'KLMN',
        names: { S: 'S(KLMN)' },
      },
      steps: [
        by('similarCut', `KN/AD = SK/SA = 2/3`, `KN = 2 · ${a}/3 = ${2 * k}`),
        by('squareArea', `S = KN² = ${4 * k * k}`),
      ],
    };
  },
};

export const SECTIONS: Readonly<Record<TaskLevel, Templates>> = { easy, medium, hard };
