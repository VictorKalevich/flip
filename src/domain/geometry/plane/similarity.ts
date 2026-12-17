import { type Rng, pick, randomInt } from '../../rng';
import type { TaskLevel } from '../../taskGame';
import { type Templates, by } from '../draft';
import { type P, between, intersection } from '../vec';
import { RATIOS, SCALENE, SQUARE_PRODUCT, bisectorFoot, bySides, either, isWhole } from './numbers';

// «Подобие» (specs/018-school-geometry/research.md, R2). Отношение p : q — всегда в несократимых числах.

/** ABC с основанием AC и точками M на AB, N на BC: BM : BA = t. */
function cut(rng: Rng, ac: number, t: number, ab = ac * (0.8 + rng() * 0.3), bc = ac * (0.8 + rng() * 0.3)) {
  const { A, B, C } = bySides(ab, bc, ac);
  return {
    points: { A, B, C, M: between(B, A, t), N: between(B, C, t) },
    lines: ['ABCA', 'MN'],
    parallel: [['MN', 'AC']],
  };
}

/** Трапеция ABCD: AD = a внизу, BC = b вверху. */
function trapezoid(rng: Rng, a: number, b: number, height = Math.max(a, b) * (0.5 + rng() * 0.15)) {
  const shift = (a - b) * (0.25 + rng() * 0.45);
  const points: Record<'A' | 'B' | 'C' | 'D', P> = { A: [0, 0], B: [shift, height], C: [shift + b, height], D: [a, 0] };
  return points;
}

/** Основания трапеции и отрезок через точку пересечения диагоналей: a · b/(a + b) — целое. */
const HARMONIC = (() => {
  const out: Array<readonly [number, number]> = [];
  for (let a = 6; a <= 45; a++)
    for (let b = 3; b < a; b++) if (isWhole((a * b) / (a + b)) && a / b >= 1.4 && a / b <= 3) out.push([a, b]);
  return out;
})();

const easy: Templates = {
  similarTriangles: (rng) => {
    const [p, q] = either(rng, pick(RATIOS, rng), [...pick(RATIOS, rng)].reverse() as [number, number]);
    const [x, y, z] = pick(SCALENE, rng);
    const u = Math.ceil(x / Math.max(p, q)) + 1;
    const w = Math.max(u + 1, Math.round((u * y) / x));
    const [ab, bc] = [p * u, p * w];
    const ac = (bc * z) / y;
    const [first, second] = [bySides(ab, bc, ac), bySides(q * u, q * w, (ac * q) / p)];
    const gap = ac + (ac + (ac * q) / p) * 0.22;
    const move = (point: P): P => [point[0] + gap, point[1]];
    return {
      facts: ['△ABC ∼ △A₁B₁C₁'],
      given: { AB: ab, BC: bc, 'A₁B₁': q * u },
      find: 'B₁C₁',
      answer: q * w,
      figure: {
        points: { ...first, 'A₁': move(second.A), 'B₁': move(second.B), 'C₁': move(second.C) },
        lines: ['ABCA', 'A₁B₁C₁A₁'],
      },
      steps: [by('similarSides', 'B₁C₁/BC = A₁B₁/AB', `B₁C₁ = ${bc} · ${q * u}/${ab} = ${q * w}`)],
    };
  },

  parallelCut: (rng) => {
    const [p, q] = pick(RATIOS, rng);
    const u = randomInt(rng, 2, p + q > 6 ? 4 : 6);
    const w = randomInt(rng, 2, p + q > 6 ? 5 : 7);
    const [bm, ba, mn, ac] = [p * u, q * u, p * w, q * w];
    const ab = ac * (0.8 + rng() * 0.3);
    const bc = ac * (0.8 + rng() * 0.3);
    const figure = cut(rng, ac, p / q, ba, (ba * bc) / ab);
    const scaleOk = Math.abs(ba - (ba * bc) / ab) < ac && ba + (ba * bc) / ab > ac * 1.15;
    if (!scaleOk) return null;
    return {
      facts: [['triangle', 'ABC'], 'MN ∥ AC'],
      given: { BM: bm, AB: ba, AC: ac },
      find: 'MN',
      answer: mn,
      figure,
      steps: [by('similarCut', 'MN/AC = BM/AB', `MN = ${ac} · ${bm}/${ba} = ${mn}`)],
    };
  },

  butterfly: (rng) => {
    const [p, q] = pick(RATIOS, rng);
    const u = randomInt(rng, 2, p + q > 6 ? 4 : 6);
    const w = randomInt(rng, 2, p + q > 6 ? 4 : 6);
    const [ao, od, ab, cd] = [p * u, q * u, p * w, q * w];
    // AOB с AB наверху; C и D — на продолжениях за O, в q/p раз дальше.
    const bo = ao * (0.85 + rng() * 0.3);
    if (ao + bo < ab * 1.2 || Math.abs(ao - bo) > ab * 0.8) return null;
    const t = bySides(ao, bo, ab);
    const [A, B]: [P, P] = [[0, t.B[1]], [ab, t.B[1]]];
    const O: P = [t.B[0], 0];
    const past = (point: P): P => between(O, point, -q / p);
    return {
      facts: ['AB ∥ CD', ['linesCross', 'AD', 'BC', 'O']],
      given: { AO: ao, OD: od, AB: ab },
      find: 'CD',
      answer: cd,
      figure: { points: { A, B, O, C: past(B), D: past(A) }, lines: ['AODCOBA'], parallel: [['AB', 'CD']] },
      steps: [by('similarCross', 'CD/AB = OD/AO', `CD = ${ab} · ${od}/${ao} = ${cd}`)],
    };
  },

  thales: (rng) => {
    const [p, q] = either(rng, pick(RATIOS, rng), [...pick(RATIOS, rng)].reverse() as [number, number]);
    const [u, w] = [randomInt(rng, 2, 4), randomInt(rng, 2, 5)];
    const [bm, ma, bn, nc] = [p * u, q * u, p * w, q * w];
    const [ab, bc] = [bm + ma, bn + nc];
    if (Math.max(ab, bc) > 1.8 * Math.min(ab, bc)) return null;
    const ac = Math.sqrt(ab * ab + bc * bc - 2 * ab * bc * (0.2 + rng() * 0.3));
    return {
      facts: [['triangle', 'ABC'], 'MN ∥ AC'],
      given: { BM: bm, AM: ma, BN: bn },
      find: 'NC',
      answer: nc,
      figure: cut(rng, ac, p / (p + q), ab, bc),
      steps: [by('thales', 'NC/BN = AM/BM', `NC = ${bn} · ${ma}/${bm} = ${nc}`)],
    };
  },
};

const medium: Templates = {
  trapezoidDiagonals: (rng) => {
    const [p, q] = pick(RATIOS, rng);
    const w = randomInt(rng, 3, p + q > 6 ? 4 : 7);
    const u = randomInt(rng, 2, 5);
    const [bc, ad] = [p * w, q * w];
    const { A, B, C, D } = trapezoid(rng, ad, bc);
    const O = intersection(A, C, B, D);
    const k = (q * u) / Math.hypot(O[0], O[1]);
    // Растягиваем так, чтобы и основания, и отрезки диагонали были целыми: высота подбирается под AO.
    const need = (q * u) ** 2 - O[0] ** 2;
    if (need <= 0 || k > 1.6 || k < 0.6) return null;
    const stretch = Math.sqrt(need) / O[1];
    const tall = (point: P): P => [point[0], point[1] * stretch];
    const sum = bc + ad;
    return {
      facts: [['trapezoid', 'ABCD', 'AD', 'BC'], ['diagonalsMeet', 'O'], `AD + BC = ${sum}`],
      given: { AO: q * u, OC: p * u },
      find: 'AD',
      answer: ad,
      figure: {
        points: { A, B: tall(B), C: tall(C), D, O: tall(O) },
        lines: ['ABCDA', 'AOC', 'BOD'],
        parallel: [['BC', 'AD']],
      },
      steps: [
        by('similarCross', `AD/BC = AO/OC = ${q * u}/${p * u} = ${q}/${p}`),
        by('ratioAndSum', `AD = ${sum} · ${q}/(${q} + ${p}) = ${ad}`),
      ],
    };
  },

  cutWithParts: (rng) => {
    const [p, q] = pick(RATIOS, rng);
    const [u, w] = [randomInt(rng, 2, 5), randomInt(rng, 2, 6)];
    const [bm, ma, ac, mn] = [p * u, (q - p) * u, q * w, p * w];
    const ab = bm + ma;
    if (ab > 1.4 * ac || ab < 0.6 * ac) return null;
    return {
      facts: [['triangle', 'ABC'], 'MN ∥ AC'],
      given: { BM: bm, AM: ma, AC: ac },
      find: 'MN',
      answer: mn,
      figure: cut(rng, ac, p / q, ab, (ac + ab) * (0.45 + rng() * 0.12)),
      steps: [
        by('sumOfParts', `AB = ${bm} + ${ma} = ${ab}`),
        by('similarCut', 'MN/AC = BM/AB', `MN = ${ac} · ${bm}/${ab} = ${mn}`),
      ],
    };
  },

  areas: (rng) => {
    const [p, q] = either(rng, pick(RATIOS, rng), [...pick(RATIOS, rng)].reverse() as [number, number]);
    const u = randomInt(rng, 1, 3) * (Math.max(p, q) < 4 ? 2 : 1);
    const m = randomInt(rng, 2, 5);
    const [ab, a1b1] = [p * u, q * u];
    const [area, answer] = [p * p * m, q * q * m];
    // Высота к стороне AB задаётся площадью: AC = основание, B — над ним.
    const base = ab * (1.05 + rng() * 0.2);
    const height = (2 * area) / base;
    if (height >= ab * 0.97 || height < ab * 0.55) return null;
    const x = Math.sqrt(ab * ab - height * height);
    const gap = base + (base + (base * q) / p) * 0.22;
    const second = (point: P): P => [gap + (point[0] * q) / p, (point[1] * q) / p];
    const [A, B, C]: [P, P, P] = [[0, 0], [x, height], [base, 0]];
    return {
      facts: ['△ABC ∼ △A₁B₁C₁'],
      given: { AB: ab, 'A₁B₁': a1b1, 'S_{ABC}': area },
      find: 'S_{A₁B₁C₁}',
      ask: ['areaTriangle', 'A₁B₁C₁'],
      answer,
      figure: {
        points: { A, B, C, 'A₁': second(A), 'B₁': second(B), 'C₁': second(C) },
        lines: ['ABCA', 'A₁B₁C₁A₁'],
        fill: 'S(A₁B₁C₁)',
      },
      steps: [
        by('sideRatio', `A₁B₁/AB = ${a1b1}/${ab} = ${q}/${p}`),
        by('areaRatio', `S_{A₁B₁C₁} = ${area} · (${q}/${p})² = ${answer}`),
      ],
    };
  },

  altitudeProduct: (rng) => {
    const { p, q, root } = pick(SQUARE_PRODUCT, rng);
    return {
      facts: [
        ['rightTriangle', 'ABC', 'C'],
        ['altitude', 'CH', 'AB'],
      ],
      given: { AH: p, HB: q },
      find: 'CH',
      answer: root,
      figure: {
        points: { A: [0, 0], H: [p, 0], B: [p + q, 0], C: [p, root] },
        lines: ['AHBCA', 'CH'],
        right: ['ACB', 'CHB'],
      },
      steps: [by('altitudeProduct', `CH² = AH · HB = ${p} · ${q} = ${p * q}`, `CH = √{${p * q}} = ${root}`)],
    };
  },

  bisector: (rng) => {
    const [p, q] = either(rng, pick(RATIOS, rng), [...pick(RATIOS, rng)].reverse() as [number, number]);
    const [u, w] = [randomInt(rng, 2, 5), randomInt(rng, 1, 4)];
    const [ab, bc, ad, dc] = [p * u, q * u, p * w, q * w];
    const ac = ad + dc;
    if (ac > 0.92 * (ab + bc) || ac < 1.15 * Math.abs(ab - bc) || ac < 0.5 * Math.max(ab, bc)) return null;
    return {
      facts: [
        ['triangle', 'ABC'],
        ['bisector', 'BD', 'ABC'],
      ],
      given: { AB: ab, BC: bc, AC: ac },
      find: 'AD',
      answer: ad,
      figure: {
        points: { ...bySides(ab, bc, ac), D: bisectorFoot(ab, bc, ac) },
        lines: ['ABCDA', 'BD'],
        equalAngles: [['ABD', 'DBC']],
      },
      steps: [
        by('bisectorRatio', `AD/DC = AB/BC = ${ab}/${bc} = ${p}/${q}`),
        by('ratioAndSum', `AD = ${ac} · ${p}/(${p} + ${q}) = ${ad}`),
      ],
    };
  },

  legProjection: (rng) => {
    const { p, q, root } = pick(
      SQUARE_PRODUCT.filter((s) => s.p < s.q && s.p / s.q > 0.2 && s.p / s.q < 0.8),
      rng,
    );
    const height = Math.sqrt(p * (q - p));
    return {
      facts: [
        ['rightTriangle', 'ABC', 'C'],
        ['altitude', 'CH', 'AB'],
      ],
      given: { AB: q, AH: p },
      find: 'AC',
      answer: root,
      figure: {
        points: { A: [0, 0], H: [p, 0], B: [q, 0], C: [p, height] },
        lines: ['AHBCA', 'CH'],
        right: ['ACB', 'CHB'],
      },
      steps: [by('legProduct', `AC² = AB · AH = ${q} · ${p} = ${p * q}`, `AC = √{${p * q}} = ${root}`)],
    };
  },
};

const hard: Templates = {
  throughDiagonals: (rng) => {
    const [a, b] = pick(HARMONIC, rng);
    const part = (a * b) / (a + b);
    const { A, B, C, D } = trapezoid(rng, a, b);
    const O = intersection(A, C, B, D);
    const t = O[1] / B[1];
    return {
      facts: [
        ['trapezoid', 'ABCD', 'AD', 'BC'],
        ['diagonalsMeet', 'O'],
        ['segmentThrough', 'EF', 'O'],
        'EF ∥ AD',
      ],
      given: { AD: a, BC: b },
      find: 'EF',
      answer: 2 * part,
      figure: {
        points: { A, B, C, D, O, E: between(A, B, t), F: between(D, C, t) },
        lines: ['AEBCFDA', 'AOC', 'BOD', 'EOF'],
        parallel: [['BC', 'AD']],
      },
      steps: [
        by('similarCross', `OC/AO = BC/AD = ${b}/${a}`),
        by('similarCut', `OF/AD = OC/AC = ${b}/(${a} + ${b})`, `OF = ${a} · ${b}/${a + b} = ${part}`),
        by('similarCut', `EO/AD = BO/BD = ${b}/(${a} + ${b})`, `EO = ${part}`),
        by('sumOfParts', `EF = ${part} + ${part} = ${2 * part}`),
      ],
    };
  },

  squareInTriangle: (rng) => {
    const [a, h] = pick(HARMONIC, rng);
    const [base, height] = either(rng, [a, h] as const, [h, a] as const);
    const x = (a * h) / (a + h);
    const top = base * (0.35 + rng() * 0.3);
    const [A, B, C]: [P, P, P] = [[0, 0], [top, height], [base, 0]];
    const [K, L] = [between(A, B, x / height), between(C, B, x / height)];
    return {
      facts: [
        ['triangle', 'ABC'],
        ['squareIn', 'KLMN', 'ABC', 'MN', 'AC'],
        ['altitude', 'BH', 'AC'],
      ],
      given: { AC: base, BH: height },
      find: 'KL',
      answer: x,
      figure: {
        points: { A, B, C, K, L, M: [L[0], 0], N: [K[0], 0], H: [top, 0] },
        lines: ['ABCA', 'NKLM', 'BH'],
        right: ['BHC'],
        names: { x: 'KL' },
      },
      steps: [
        by('squareTop', `KL/AC = (BH − KL)/BH`, `x/${base} = (${height} − x)/${height}`),
        by('solveX', `x · (${base} + ${height}) = ${base} · ${height}`, `x = ${base * height}/${base + height} = ${x}`),
      ],
    };
  },

  cutArea: (rng) => {
    const [p, q] = pick(RATIOS, rng);
    const m = randomInt(rng, 1, 5) * (q < 4 ? 2 : 1);
    const [whole, top] = [q * q * m, p * p * m];
    const ac = Math.sqrt(whole) * (1.45 + rng() * 0.25);
    const height = (2 * whole) / ac;
    const x = ac * (0.3 + rng() * 0.4);
    const ab = Math.hypot(x, height);
    const bc = Math.hypot(ac - x, height);
    return {
      facts: [['triangle', 'ABC'], 'MN ∥ AC', `BM : AM = ${p} : ${q - p}`],
      given: { 'S_{ABC}': whole },
      find: 'S_{AMNC}',
      ask: ['areaQuadrilateral', 'AMNC'],
      answer: whole - top,
      figure: { ...cut(rng, ac, p / q, ab, bc), fill: 'S(AMNC)' },
      steps: [
        by('similarCut', `BM/AB = ${p}/(${p} + ${q - p}) = ${p}/${q}`),
        by('areaRatio', `S_{MBN} = ${whole} · (${p}/${q})² = ${top}`),
        by('differenceOfParts', `S_{AMNC} = ${whole} − ${top} = ${whole - top}`),
      ],
    };
  },

  extendedSides: (rng) => {
    const [p, q] = pick(RATIOS, rng);
    const [u, w] = [randomInt(rng, 2, 5), randomInt(rng, 1, 4)];
    const [bc, ad] = [p * u, q * u];
    const [kb, ab] = [p * w, (q - p) * w];
    const ka = kb + ab;
    const kd = ad * (0.75 + rng() * 0.35);
    if (ka + kd < ad * 1.2 || Math.abs(ka - kd) > ad * 0.75) return null;
    const { A, B: K, C: D } = bySides(ka, kd, ad);
    return {
      facts: [
        ['trapezoid', 'ABCD', 'AD', 'BC'],
        ['extensionsMeet', 'AB', 'CD', 'K'],
      ],
      given: { AD: ad, BC: bc, AB: ab },
      find: 'KB',
      answer: kb,
      figure: {
        points: { A, D, K, B: between(K, A, p / q), C: between(K, D, p / q) },
        lines: ['ABCDA', 'BKC'],
        parallel: [['BC', 'AD']],
        names: { x: 'KB' },
      },
      steps: [
        by('extendedSimilar', 'KB/KA = BC/AD', `x/(x + ${ab}) = ${bc}/${ad} = ${p}/${q}`),
        by('solveX', `${q}x = ${p}x + ${p} · ${ab}`, `x = ${p * ab}/${q - p} = ${kb}`),
      ],
    };
  },
};

export const SIMILARITY: Readonly<Record<TaskLevel, Templates>> = { easy, medium, hard };
