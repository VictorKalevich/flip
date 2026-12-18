import { pick, randomInt } from '../../rng';
import type { TaskLevel } from '../../taskGame';
import { type Draft, type Templates, by } from '../draft';
import { toNumber, value, valueText } from '../value';
import { type P, circumcenter, dist, incenter, intersection, middle, polar } from '../vec';
import { HERON, PYTHAGOREAN, RATIOS, SQUARE_PRODUCT, bySides, heronArea, isWhole, mixed, rightAtC } from './numbers';

// «Окружность» (specs/018-school-geometry/research.md, R2).

const O: P = [0, 0];
const pi = (n: number) => value(n, { pi: true });

/** Радиус и угол, при которых у сектора и дуги целый множитель при π. */
const SECTORS = [3, 4, 5, 6, 8, 9, 10, 12]
  .flatMap((r) => [30, 36, 40, 45, 60, 72, 90, 100, 120, 135, 150].map((angle) => ({ r, angle })))
  .map((s) => ({ ...s, area: (s.r * s.r * s.angle) / 360, arc: (s.r * s.angle) / 180 }));

/** Вписанная окружность: r = S/p с небольшим знаменателем. */
const INRADIUS = HERON.map((sides) => {
  const p = (sides[0] + sides[1] + sides[2]) / 2;
  const area = heronArea(sides);
  return { sides, p, area, r: value(area, { d: p }) };
}).filter(({ p, r }) => isWhole(p) && r.d <= 5);

/** Описанный четырёхугольник по отрезкам касательных от вершин: радиус — из суммы углов при центре. */
function tangential(parts: readonly [number, number, number, number]) {
  let [low, high] = [0, 100];
  const turn = (r: number) => parts.reduce((s, t) => s + 2 * Math.atan(t / r), 0);
  for (let i = 0; i < 60; i++) {
    const r = (low + high) / 2;
    if (turn(r) > 2 * Math.PI) low = r;
    else high = r;
  }
  const r = (low + high) / 2;
  let angle = 200;
  const points = parts.map((t) => {
    const half = (Math.atan(t / r) * 180) / Math.PI;
    const point = polar(angle - half, Math.hypot(r, t));
    angle -= 2 * half;
    return point;
  });
  return { r, points: { A: points[0]!, B: points[1]!, C: points[2]!, D: points[3]! } };
}

const easy: Templates = {
  inscribed: (rng) => {
    const half = randomInt(rng, 25, 72);
    const start = 270 - half + randomInt(rng, -15, 15);
    const C = polar(90 + randomInt(rng, -35, 35));
    return {
      facts: [
        ['circle', 'O'],
        ['onCircle', 'A', 'B', 'C'],
      ],
      given: { '∠AOB': 2 * half },
      find: '∠ACB',
      answer: half,
      figure: { points: { O, A: polar(start), B: polar(start + 2 * half), C }, lines: ['AOB', 'ACB'], circles: [{ center: 'O', r: 1 }] },
      steps: [by('inscribedHalf', `∠ACB = ∠AOB/2 = ${2 * half}°/2 = ${half}°`)],
    };
  },

  central: (rng) => {
    const half = randomInt(rng, 28, 72);
    const start = 270 - half + randomInt(rng, -15, 15);
    const C = polar(90 + randomInt(rng, -35, 35));
    return {
      facts: [
        ['circle', 'O'],
        ['onCircle', 'A', 'B', 'C'],
      ],
      given: { '∠ACB': half },
      find: '∠AOB',
      answer: 2 * half,
      figure: { points: { O, A: polar(start), B: polar(start + 2 * half), C }, lines: ['AOB', 'ACB'], circles: [{ center: 'O', r: 1 }] },
      steps: [by('centralDouble', `∠AOB = 2 · ∠ACB = 2 · ${half}° = ${2 * half}°`)],
    };
  },

  tangent: (rng) => {
    const [ab, r, ao] = pick(PYTHAGOREAN, rng);
    return {
      facts: [
        ['circle', 'O'],
        ['tangent', 'AB', 'B', 'O'],
      ],
      given: { AO: ao, OB: r },
      find: 'AB',
      answer: ab,
      figure: { points: { O, B: [0, -r], A: [ab, -r] }, lines: ['OBAO'], circles: [{ center: 'O', r }] },
      steps: [
        by('tangentRadius', '∠OBA = 90°'),
        by('pythagoras', `AB² = ${ao}² − ${r}² = ${ab * ab}`, `AB = √{${ab * ab}} = ${ab}`),
      ],
    };
  },

  circumference: (rng) => {
    const r = randomInt(rng, 3, 15);
    return {
      facts: [['circle', 'O']],
      given: { OA: r },
      find: 'C',
      ask: ['circumference'],
      answer: pi(2 * r),
      figure: { points: { O, A: polar(randomInt(rng, -30, 30), r) }, lines: ['OA'], circles: [{ center: 'O', r }], names: { C: 'C(O)' } },
      steps: [by('circumferenceFormula', `C = 2π · OA = 2π · ${r} = ${2 * r}π`)],
    };
  },

  area: (rng): Draft => {
    const r = randomInt(rng, 2, 12);
    const tilt = randomInt(rng, -30, 30);
    const base = {
      find: 'S',
      ask: ['areaCircle'],
      answer: pi(r * r),
    } as const;
    const circles = [{ center: 'O', r }];
    if (rng() < 0.5) {
      return {
        ...base,
        facts: [['circle', 'O']],
        given: { OA: r },
        figure: { points: { O, A: polar(tilt, r) }, lines: ['OA'], circles, fill: 'S(O)', names: { S: 'S(O)' } },
        steps: [by('circleArea', `S = π · OA² = π · ${r}² = ${r * r}π`)],
      };
    }
    return {
      ...base,
      facts: [
        ['circle', 'O'],
        ['diameter', 'AB', 'O'],
      ],
      given: { AB: 2 * r },
      figure: { points: { O, A: polar(tilt + 180, r), B: polar(tilt, r) }, lines: ['AB'], circles, fill: 'S(O)', names: { S: 'S(O)' } },
      steps: [by('half', `OA = AB/2 = ${r}`), by('circleArea', `S = π · ${r}² = ${r * r}π`)],
    };
  },

  onDiameter: (rng) => {
    const a = pick([randomInt(rng, 25, 43), randomInt(rng, 47, 65)], rng);
    return {
      facts: [
        ['circle', 'O'],
        ['diameter', 'AB', 'O'],
        ['onCircle', 'C'],
      ],
      given: { '∠A': a },
      find: '∠B',
      answer: 90 - a,
      figure: {
        points: { O, A: [-1, 0], B: [1, 0], C: polar(2 * a) },
        lines: ['ABCA'],
        circles: [{ center: 'O', r: 1 }],
      },
      steps: [by('angleOnDiameter', '∠ACB = 90°'), by('acuteSum', `∠B = 90° − ${a}° = ${90 - a}°`)],
    };
  },
};

const medium: Templates = {
  chord: (rng) => {
    const [half, h, r] = pick(PYTHAGOREAN, rng);
    return {
      facts: [['circle', 'O'], ['chord', 'AB'], 'OH ⊥ AB'],
      given: { OA: r, OH: h },
      find: 'AB',
      answer: 2 * half,
      figure: {
        points: { O, A: [-half, -h], B: [half, -h], H: [0, -h] },
        lines: ['AHB', 'AO', 'OH'],
        circles: [{ center: 'O', r }],
        right: ['OHB'],
      },
      steps: [
        by('pythagoras', `AH² = ${r}² − ${h}² = ${half * half}`, `AH = ${half}`),
        by('chordHalved', `AB = 2 · AH = ${2 * half}`),
      ],
    };
  },

  twoTangents: (rng) => {
    const a = pick([randomInt(rng, 40, 86), randomInt(rng, 94, 110)], rng);
    const half = 90 - a / 2;
    const away = 1 / Math.sin((a / 2) * (Math.PI / 180));
    return {
      facts: [
        ['circle', 'O'],
        ['tangent', 'AB', 'B', 'O'],
        ['tangent', 'AC', 'C', 'O'],
      ],
      given: { '∠BAC': a },
      find: '∠BOC',
      answer: 180 - a,
      figure: {
        points: { O, A: [-away, 0], B: polar(180 - half), C: polar(180 + half) },
        lines: ['ABOCA'],
        circles: [{ center: 'O', r: 1 }],
      },
      steps: [
        by('tangentRadius', '∠ABO = ∠ACO = 90°'),
        by('quadrilateralSum', `∠BOC = 360° − 90° − 90° − ${a}° = ${180 - a}°`),
      ],
    };
  },

  inscribedQuadrilateral: (rng) => {
    const [one, two, three] = [randomInt(rng, 28, 52), randomInt(rng, 28, 52), randomInt(rng, 30, 46)];
    const start = 200;
    const A = polar(start);
    const B = polar(start - 2 * three);
    const C = polar(start - 2 * three - 2 * (180 - one - two - three));
    const D = polar(start + 2 * one);
    return {
      facts: [['inscribedPolygon', 'ABCD']],
      given: { '∠ABD': one, '∠CAD': two },
      find: '∠ABC',
      answer: one + two,
      figure: {
        points: { o: O, A, B, C, D },
        lines: ['ABCDA', 'AC', 'BD'],
        circles: [{ center: 'o', r: 1 }],
      },
      steps: [
        by(['inscribedSameArc', 'CD'], `∠CBD = ∠CAD = ${two}°`),
        by('angleParts', `∠ABC = ${one}° + ${two}° = ${one + two}°`),
      ],
    };
  },

  inradiusRight: (rng) => {
    const [a, b, c] = pick(PYTHAGOREAN, rng);
    const r = (a + b - c) / 2;
    const { A, B, C } = rightAtC(a, b);
    return {
      facts: [
        ['rightTriangle', 'ABC', 'C'],
        ['inscribedCircle', 'ABC', 'O'],
      ],
      given: { AC: a, BC: b },
      find: 'r',
      ask: ['inradius'],
      answer: r,
      figure: {
        points: { A, B, C, O: [a - r, r], K: [a - r, 0] },
        lines: ['ABCA', 'OK'],
        right: ['ACB', 'OKA'],
        circles: [{ center: 'O', r }],
        names: { r: 'OK' },
      },
      steps: [
        by('pythagoras', `AB² = ${a}² + ${b}² = ${c * c}`, `AB = ${c}`),
        by('tangentSegments', `r = (AC + BC − AB)/2 = (${a} + ${b} − ${c})/2 = ${r}`),
      ],
    };
  },

  circumradiusRight: (rng) => {
    const [a, b, c] = pick(
      PYTHAGOREAN.filter((s) => s[2] % 2 === 0),
      rng,
    );
    const { A, B, C } = rightAtC(a, b);
    const M = middle(A, B);
    return {
      facts: [
        ['rightTriangle', 'ABC', 'C'],
        ['circumscribedCircle', 'ABC', 'O'],
      ],
      given: { AC: a, BC: b },
      find: 'R',
      ask: ['circumradius'],
      answer: c / 2,
      figure: {
        points: { A, B, C, O: M },
        lines: ['AOBCA', 'OC'],
        right: ['ACB'],
        circles: [{ center: 'O', r: c / 2 }],
        names: { R: 'OC' },
      },
      steps: [
        by('pythagoras', `AB² = ${a}² + ${b}² = ${c * c}`, `AB = ${c}`),
        by('hypotenuseIsDiameter', `R = AB/2 = ${c / 2}`),
      ],
    };
  },

  sector: (rng) => {
    const { r, angle, area } = pick(
      SECTORS.filter((s) => isWhole(s.area)),
      rng,
    );
    return {
      facts: [['circle', 'O']],
      given: { OA: r, '∠AOB': angle },
      find: 'S',
      ask: ['areaSector', 'AOB'],
      answer: pi(area),
      figure: {
        points: { O, A: polar(90 + angle / 2, r), B: polar(90 - angle / 2, r) },
        lines: ['AOB'],
        circles: [{ center: 'O', r }],
        fill: 'sector(AOB)',
        names: { S: 'sector(AOB)' },
      },
      steps: [by('circleArea', `π · ${r}² = ${r * r}π`), by('sectorShare', `S = ${r * r}π · ${angle}/360 = ${valueText(pi(area))}`)],
    };
  },

  arc: (rng) => {
    const { r, angle, arc } = pick(
      SECTORS.filter((s) => isWhole(s.arc)),
      rng,
    );
    return {
      facts: [['circle', 'O']],
      given: { OA: r, '∠AOB': angle },
      find: 'l',
      ask: ['arcLength', 'AB'],
      answer: pi(arc),
      figure: {
        points: { O, A: polar(90 + angle / 2, r), B: polar(90 - angle / 2, r) },
        lines: ['AOB'],
        circles: [{ center: 'O', r }],
        names: { l: 'arc(AOB)' },
      },
      steps: [by('circumferenceFormula', `2π · ${r} = ${2 * r}π`), by('arcShare', `l = ${2 * r}π · ${angle}/360 = ${valueText(pi(arc))}`)],
    };
  },

  circumscribedQuadrilateral: (rng) => {
    const parts = [randomInt(rng, 3, 8), randomInt(rng, 2, 6), randomInt(rng, 2, 6), randomInt(rng, 3, 8)] as const;
    const [a, b, c, d] = parts;
    const { r, points } = tangential(parts);
    const [ab, bc, cd, ad] = [a + b, b + c, c + d, a + d];
    return {
      facts: [['circumscribedPolygon', 'ABCD']],
      given: { AB: ab, BC: bc, CD: cd },
      find: 'AD',
      answer: ad,
      figure: { points: { o: O, ...points }, lines: ['ABCDA'], circles: [{ center: 'o', r }] },
      steps: [by('circumscribedSums', 'AB + CD = BC + AD', `AD = ${ab} + ${cd} − ${bc} = ${ad}`)],
    };
  },
};

const hard: Templates = {
  crossingChords: (rng) => {
    const [p, q] = pick(RATIOS, rng);
    const x = randomInt(rng, 1, 4) * (q < 4 ? 2 : 1);
    const product = p * q * x * x;
    const options = Array.from({ length: 30 }, (_, i) => i + 2).filter(
      (n) => product % n === 0 && n !== p * x && n !== q * x && n / (product / n) < 4 && product / n / n < 4,
    );
    if (options.length === 0) return null;
    const ae = pick(options, rng);
    const eb = product / ae;
    const [ce, ed] = [p * x, q * x];
    const angle = randomInt(rng, 60, 115);
    const [A, B, C, D]: [P, P, P, P] = [[-ae, 0], [eb, 0], polar(angle, ce), polar(angle + 180, ed)];
    const center = circumcenter(A, B, C);
    return {
      facts: [['chordsMeet', 'AB', 'CD', 'E'], `CE : ED = ${p} : ${q}`],
      given: { AE: ae, EB: eb },
      find: 'ED',
      answer: ed,
      figure: {
        points: { o: center, A, B, C, D, E: O },
        lines: ['AEB', 'CED'],
        circles: [{ center: 'o', r: dist(center, A) }],
        names: { x },
      },
      steps: [
        by('chordsProduct', `CE · ED = AE · EB = ${ae} · ${eb} = ${product}`),
        by(['ratioX', 'CE', 'ED', String(p), String(q)], `${p}x · ${q}x = ${product}`, `x² = ${product}/${p * q} = ${x * x}`, `x = ${x}`),
        by('takeParts', `ED = ${q} · ${x} = ${ed}`),
      ],
    };
  },

  tangentAndSecant: (rng) => {
    const { p: ac, q: ad, root: ab } = pick(
      SQUARE_PRODUCT.filter((s) => s.p < s.q && s.q / s.p >= 1.7),
      rng,
    );
    const cd = ad - ac;
    const depth = cd * (0.1 + rng() * 0.25);
    const r = Math.hypot(cd / 2, depth);
    const center: P = [ac + cd / 2, -depth];
    // B — точка касания с той стороны, где дуга короче: над секущей.
    const away = Math.hypot(...center);
    const tilt = (Math.atan2(center[1], center[0]) * 180) / Math.PI;
    const B = polar(tilt + (Math.asin(r / away) * 180) / Math.PI, ab);
    return {
      facts: [
        ['tangent', 'AB', 'B', 'O'],
        ['secantFrom', 'A', 'C', 'D'],
      ],
      given: { AC: ac, CD: cd },
      find: 'AB',
      answer: ab,
      figure: { points: { O: center, A: O, B, C: [ac, 0], D: [ad, 0] }, lines: ['ACD', 'AB'], circles: [{ center: 'O', r }] },
      steps: [
        by('sumOfParts', `AD = ${ac} + ${cd} = ${ad}`),
        by('tangentSecant', `AB² = AC · AD = ${ac} · ${ad} = ${ac * ad}`, `AB = √{${ac * ad}} = ${ab}`),
      ],
    };
  },

  commonTangent: (rng) => {
    const { p: big, q: small, root } = pick(
      SQUARE_PRODUCT.filter((s) => s.p > s.q && s.p / s.q <= 4),
      rng,
    );
    const length = 2 * root;
    const [one, two]: [P, P] = [[0, big], [length, small]];
    return {
      facts: [
        ['circlesTouch', 'O', 'O₁'],
        ['commonTangent', 'AB'],
      ],
      given: { OA: big, 'O₁B': small },
      find: 'AB',
      answer: length,
      figure: {
        points: { O: one, 'O₁': two, A: [0, 0], B: [length, 0] },
        lines: ['OA', 'O₁B', 'AB'],
        circles: [
          { center: 'O', r: big },
          { center: 'O₁', r: small },
        ],
        right: ['OAB', 'O₁BA'],
        extra: { points: { H: [0, small] }, lines: ['O₁H', 'OO₁'], right: ['OHO₁'] },
      },
      steps: [
        by('centersDistance', `OO₁ = ${big} + ${small} = ${big + small}`),
        by(['radiiDifference', 'O₁H', 'OA'], `OH = ${big} − ${small} = ${big - small}`),
        by('pythagoras', `O₁H² = ${big + small}² − ${big - small}² = ${length * length}`, `O₁H = ${length}`),
        by('rectangleSide', `AB = O₁H = ${length}`),
      ],
    };
  },

  inradius: (rng) => {
    const { sides, p, area, r } = pick(INRADIUS, rng);
    const [ab, bc, ac] = mixed(sides, rng);
    const { A, B, C } = bySides(ab, bc, ac);
    const I = incenter(A, B, C);
    return {
      facts: [
        ['triangle', 'ABC'],
        ['inscribedCircle', 'ABC', 'O'],
      ],
      given: { AB: ab, BC: bc, AC: ac },
      find: 'r',
      ask: ['inradius'],
      answer: r,
      figure: {
        points: { A, B, C, O: I, K: [I[0], 0] },
        lines: ['ABCA', 'OK'],
        right: ['OKC'],
        circles: [{ center: 'O', r: toNumber(r) }],
        names: { r: 'OK', S: 'S(ABC)', p: 'p(ABC)' },
      },
      steps: [
        by('semiperimeter', `p = (${ab} + ${bc} + ${ac})/2 = ${p}`),
        by('heron', `S = √{${p} · ${p - ab} · ${p - bc} · ${p - ac}} = ${area}`),
        by('inradiusFormula', `r = S/p = ${area}/${p} = ${valueText(r)}`),
      ],
    };
  },

  betweenChords: (rng) => {
    const [one, two] = [randomInt(rng, 25, 50), randomInt(rng, 25, 50)];
    const start = 200 + randomInt(rng, 0, 20);
    const bc = (360 - 2 * one - 2 * two) * (0.4 + rng() * 0.2);
    const A = polar(start);
    const B = polar(start - 2 * one);
    const C = polar(start - 2 * one - bc);
    const D = polar(start - 2 * one - bc - 2 * two);
    return {
      facts: [
        ['onCircle', 'A', 'B', 'C', 'D'],
        ['chordsMeet', 'AC', 'BD', 'E'],
      ],
      given: { '∠ACB': one, '∠CAD': two },
      find: '∠AEB',
      answer: one + two,
      figure: {
        points: { o: O, A, B, C, D, E: intersection(A, C, B, D) },
        lines: ['AEC', 'BED', 'CB', 'AD'],
        circles: [{ center: 'o', r: 1 }],
      },
      steps: [
        by(['inscribedSameArc', 'AB'], `∠ADB = ∠ACB = ${one}°`),
        by('exteriorAngle', `∠AEB = ∠ADE + ∠DAE = ${one}° + ${two}° = ${one + two}°`),
      ],
    };
  },
};

export const CIRCLE: Readonly<Record<TaskLevel, Templates>> = { easy, medium, hard };
