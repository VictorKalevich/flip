import { pick, randomInt } from '../../rng';
import type { TaskLevel } from '../../taskGame';
import { type Templates, by } from '../draft';
import { PYTHAGOREAN } from '../plane/numbers';
import type { Solid } from '../solid';
import { value, valueText } from '../value';
import { box } from './shapes';

// «Тела вращения» (specs/019-solid-geometry/spec.md, FR-002). Объёмы и площади тел вращения — формулами: граней у них нет.

const pi = (n: number) => value(n, { pi: true });
const PI = Math.PI;

/** Цилиндр: O и O₁ — центры оснований, A — на окружности нижнего, A₁ — над ней. */
const cylinder = (r: number, h: number, names: Solid['names'], more: Partial<Solid> = {}): Solid => ({
  points: { O: [0, 0, 0], 'O₁': [0, 0, h], A: [0, -r, 0], 'A₁': [0, -r, h] },
  bodies: [{ kind: 'cylinder', base: 'O', top: 'O₁', r }],
  lines: ['OA', 'OO₁'],
  right: ['O₁OA'],
  names,
  ...more,
});

/** Конус: S — вершина, O — центр основания, A — на окружности основания. */
const cone = (r: number, h: number, names: Solid['names'], more: Partial<Solid> = {}): Solid => ({
  points: { O: [0, 0, 0], S: [0, 0, h], A: [0, -r, 0] },
  bodies: [{ kind: 'cone', base: 'O', top: 'S', r }],
  lines: ['OA', 'SO', 'SA'],
  right: ['SOA'],
  names,
  ...more,
});

/** Шар с центром O; A — на сфере спереди, чуть ниже экватора. */
const sphere = (r: number, names: Solid['names']): Solid => {
  const [lat, lon] = [-0.35, -1.1];
  return {
    points: { O: [0, 0, 0], A: [r * Math.cos(lat) * Math.cos(lon), r * Math.cos(lat) * Math.sin(lon), r * Math.sin(lat)] },
    bodies: [{ kind: 'sphere', center: 'O', r }],
    lines: ['OA'],
    names,
  };
};

const easy: Templates = {
  cylinderVolume: (rng) => {
    const [r, h] = [randomInt(rng, 2, 8), randomInt(rng, 2, 12)];
    if (h < r * 0.8 || h > r * 3) return null;
    return {
      facts: [['cylinder', 'O', 'O₁']],
      given: { OA: r, 'OO₁': h },
      find: 'V',
      ask: ['volumeCylinder'],
      answer: pi(r * r * h),
      figure: { points: {} },
      solid: cylinder(r, h, { V: PI * r * r * h }),
      steps: [by('cylinderVolume', `V = π · OA² · OO₁ = π · ${r}² · ${h} = ${r * r * h}π`)],
    };
  },

  coneVolume: (rng) => {
    const [r, h] = [randomInt(rng, 2, 9), randomInt(rng, 2, 12)];
    if ((r * r * h) % 3 !== 0 || h < r * 0.8 || h > r * 3) return null;
    return {
      facts: [['cone', 'S', 'O']],
      given: { OA: r, SO: h },
      find: 'V',
      ask: ['volumeCone'],
      answer: pi((r * r * h) / 3),
      figure: { points: {} },
      solid: cone(r, h, { V: (PI * r * r * h) / 3 }),
      steps: [by('coneVolume', `V = π · OA² · SO/3 = π · ${r}² · ${h}/3 = ${(r * r * h) / 3}π`)],
    };
  },

  cylinderLateral: (rng) => {
    const [r, h] = [randomInt(rng, 2, 8), randomInt(rng, 2, 12)];
    if (h < r * 0.8 || h > r * 3) return null;
    return {
      facts: [['cylinder', 'O', 'O₁']],
      given: { OA: r, 'OO₁': h },
      find: 'S',
      ask: ['lateralCylinder'],
      answer: pi(2 * r * h),
      figure: { points: {} },
      solid: cylinder(r, h, { S: 2 * PI * r * h }),
      steps: [by('cylinderLateral', `S = 2π · OA · OO₁ = 2π · ${r} · ${h} = ${2 * r * h}π`)],
    };
  },

  sphereArea: (rng) => {
    const r = randomInt(rng, 2, 12);
    return {
      facts: [['sphere', 'O'], ['onRim', 'O', 'A']],
      given: { OA: r },
      find: 'S',
      ask: ['surfaceSphere'],
      answer: pi(4 * r * r),
      figure: { points: {} },
      solid: sphere(r, { S: 4 * PI * r * r }),
      steps: [by('sphereArea', `S = 4π · OA² = 4π · ${r}² = ${4 * r * r}π`)],
    };
  },
};

const medium: Templates = {
  coneSlant: (rng) => {
    const [r, h, l] = pick(
      PYTHAGOREAN.filter(([a, b]) => b >= 0.8 * a && b <= 3 * a),
      rng,
    );
    return {
      facts: [['cone', 'S', 'O']],
      given: { OA: r, SO: h },
      find: 'SA',
      answer: l,
      figure: { points: {} },
      solid: cone(r, h, {}),
      steps: [by('pythagoras', `SA² = SO² + OA² = ${h}² + ${r}² = ${l * l}`, `SA = ${l}`)],
    };
  },

  coneLateral: (rng) => {
    const [r, h, l] = pick(
      PYTHAGOREAN.filter(([a, b]) => b >= 0.8 * a && b <= 3 * a),
      rng,
    );
    return {
      facts: [['cone', 'S', 'O']],
      given: { OA: r, SO: h },
      find: 'S',
      ask: ['lateralCone'],
      answer: pi(r * l),
      figure: { points: {} },
      solid: cone(r, h, { S: PI * r * l }),
      steps: [by('pythagoras', `SA² = ${h}² + ${r}² = ${l * l}`, `SA = ${l}`), by('coneLateral', `S = π · OA · SA = π · ${r} · ${l} = ${r * l}π`)],
    };
  },

  sphereVolume: (rng) => {
    const r = 3 * randomInt(rng, 1, 4);
    const answer = (4 * r ** 3) / 3;
    return {
      facts: [['sphere', 'O'], ['onRim', 'O', 'A']],
      given: { OA: r },
      find: 'V',
      ask: ['volumeSphere'],
      answer: pi(answer),
      figure: { points: {} },
      solid: sphere(r, { V: (4 * PI * r ** 3) / 3 }),
      steps: [by('sphereVolume', `V = 4π · OA³/3 = 4π · ${r}³/3 = ${answer}π`)],
    };
  },

  cylinderFull: (rng) => {
    const [r, h] = [randomInt(rng, 2, 8), randomInt(rng, 2, 12)];
    if (h < r * 0.8 || h > r * 3) return null;
    return {
      facts: [['cylinder', 'O', 'O₁']],
      given: { OA: r, 'OO₁': h },
      find: 'S',
      ask: ['fullCylinder'],
      answer: pi(2 * r * (r + h)),
      figure: { points: {} },
      solid: cylinder(r, h, { S: 2 * PI * r * (r + h) }),
      steps: [
        by('cylinderLateral', `2π · ${r} · ${h} = ${2 * r * h}π`),
        by('circleArea', `2 · π · ${r}² = ${2 * r * r}π`),
        by('sumOfParts', `S = ${2 * r * h}π + ${2 * r * r}π = ${2 * r * (r + h)}π`),
      ],
    };
  },
};

const hard: Templates = {
  coneBySlant: (rng) => {
    const [r, h, l] = pick(
      PYTHAGOREAN.filter(([a, b]) => b >= 0.8 * a && b <= 3 * a && (a * a * b) % 3 === 0),
      rng,
    );
    return {
      facts: [['cone', 'S', 'O']],
      given: { OA: r, SA: l },
      find: 'V',
      ask: ['volumeCone'],
      answer: pi((r * r * h) / 3),
      figure: { points: {} },
      solid: cone(r, h, { V: (PI * r * r * h) / 3 }),
      steps: [
        by('pythagoras', `SO² = SA² − OA² = ${l}² − ${r}² = ${h * h}`, `SO = ${h}`),
        by('coneVolume', `V = π · ${r}² · ${h}/3 = ${(r * r * h) / 3}π`),
      ],
    };
  },

  squareSection: (rng) => {
    const r = randomInt(rng, 2, 8);
    const side = 2 * r;
    // Спрашивается объём, боковая или полная поверхность: числа небольшие, а задач — больше.
    const [ask, value, note, line] = pick(
      [
        ['volumeCylinder', 2 * r ** 3, 'cylinderVolume', `V = π · ${r}² · ${side} = ${2 * r ** 3}π`],
        ['lateralCylinder', 4 * r * r, 'cylinderLateral', `S = 2π · ${r} · ${side} = ${4 * r * r}π`],
        ['fullCylinder', 6 * r * r, 'cylinderFull', `S = 2π · ${r} · ${side} + 2π · ${r}² = ${6 * r * r}π`],
      ] as const,
      rng,
    );
    const find = ask === 'volumeCylinder' ? 'V' : 'S';
    return {
      facts: [['cylinder', 'O', 'O₁'], ['squareSection', 'ABB₁A₁'], `S_{ABB₁A₁} = ${side * side}`],
      given: {},
      find,
      ask: [ask],
      answer: pi(value),
      figure: { points: {} },
      solid: {
        points: { O: [0, 0, 0], 'O₁': [0, 0, side], A: [0, -r, 0], B: [0, r, 0], 'A₁': [0, -r, side], 'B₁': [0, r, side] },
        bodies: [{ kind: 'cylinder', base: 'O', top: 'O₁', r }],
        lines: ['ABB₁A₁A', 'OO₁'],
        fill: 'ABB₁A₁',
        names: { [find]: PI * value },
      },
      steps: [by('squareSide', `AB = √{${side * side}} = ${side}`), by('half', `OA = AB/2 = ${r}`, `OO₁ = AB = ${side}`), by(note, line)],
    };
  },

  sphereInCube: (rng) => {
    const r = 3 * randomInt(rng, 1, 4);
    const a = 2 * r;
    const answer = (4 * r ** 3) / 3;
    const cube = box(a, a, a);
    return {
      facts: [['cube', 'ABCDA₁B₁C₁D₁'], ['inscribedSphere', 'O']],
      given: { AD: a },
      find: 'V',
      ask: ['volumeSphere'],
      answer: pi(answer),
      figure: { points: {} },
      solid: {
        ...cube,
        points: { ...cube.points, O: [r, r, r] },
        bodies: [{ kind: 'sphere', center: 'O', r }],
        names: { V: (4 * PI * r ** 3) / 3, R: r },
      },
      steps: [
        by('sphereInCube', `R = AD/2 = ${r}`),
        by('sphereVolume', `V = 4π · ${r}³/3 = ${valueText(pi(answer))}`),
      ],
    };
  },
};

export const REVOLUTION: Readonly<Record<TaskLevel, Templates>> = { easy, medium, hard };
