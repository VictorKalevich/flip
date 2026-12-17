import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COLOR_IDS, UNIQUE_COLOR_IDS } from '../domain/colorMemory';

// Конституция IV: контраст текста ≥ 4.5:1, графики ≥ 3:1 в обеих темах — пары из docs/design/design.md «Цвета».
const css = readFileSync(join(__dirname, 'theme.css'), 'utf8');

function tokens(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) out[m[1]!] = m[2]!;
  return out;
}

// Блок тёмной темы — последний в theme.css.
const darkStart = css.indexOf(":root[data-theme='dark']");
const light = tokens(css.slice(0, darkStart));
const dark = tokens(css.slice(darkStart));

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const THEME_TOKENS = ['bg', 'surface', 'ink', 'muted', 'line', 'track', 'primary', 'primaryInk', 'primarySoft',
  'primaryText', 'cardBack', 'cardBackMark', 'success', 'successSoft', 'successEdge', 'danger', 'dangerSoft', 'gold',
  'tray', 'trayLine', 'cellMark', 'forkText', 'forkText2', 'mark1', 'mark2', 'mark3', 'mark4'];

/** Фоны клетки судоку: обычный, группа выбранной, выбранная. */
const CELL_BACKGROUNDS = ['surface', 'track', 'cellMark'];
const onCell = (tokens: string[]) => tokens.flatMap((t) => CELL_BACKGROUNDS.map((bg): [string, string] => [t, bg]));

const TEXT_PAIRS: Array<[string, string]> = [
  ['ink', 'bg'],
  ['ink', 'surface'],
  ['ink', 'primarySoft'],
  ['ink', 'successSoft'],
  ['ink', 'track'],
  ['ink', 'cellMark'],
  ['muted', 'bg'],
  ['muted', 'surface'],
  ['muted', 'track'],
  ['muted', 'cellMark'],
  ['primaryInk', 'primary'],
  ['primaryText', 'bg'],
  ['primaryText', 'surface'],
  ['primaryText', 'primarySoft'],
  ['primaryText', 'track'],
  ['primaryText', 'cellMark'],
  ['success', 'successSoft'],
  ['success', 'surface'],
  ['danger', 'dangerSoft'],
  ['danger', 'surface'],
  ['danger', 'bg'],
  ...onCell(['forkText', 'forkText2']),
];

const GRAPHIC_PAIRS: Array<[string, string]> = [
  ['primary', 'bg'],
  ['primary', 'surface'],
  ['primary', 'track'],
  ['cardBack', 'bg'],
  ['successEdge', 'surface'],
  ['successEdge', 'bg'],
  ['danger', 'bg'],
  ['trayLine', 'tray'],
  ...onCell(['mark1', 'mark2', 'mark3', 'mark4']),
];

describe.each([
  ['light', light],
  ['dark', dark],
] as const)('%s theme', (_name, theme) => {
  it('defines every color token', () => {
    for (const t of THEME_TOKENS) expect(theme[t], t).toMatch(/^#[0-9a-fA-F]{6}$/);
  });

  it.each(TEXT_PAIRS)('text %s on %s ≥ 4.5:1', (fg, bg) => {
    expect(contrast(theme[fg]!, theme[bg]!)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(GRAPHIC_PAIRS)('graphic %s on %s ≥ 3:1', (fg, bg) => {
    expect(contrast(theme[fg]!, theme[bg]!)).toBeGreaterThanOrEqual(3);
  });
});

/** CIE L*a*b* (D65). */
function lab(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** Воспринимаемая разница цветов CIEDE2000: 0 — одинаковые, 100 — чёрный и белый. */
function colorDifference(hex1: string, hex2: string): number {
  const rad = Math.PI / 180;
  const [l1, a1, b1] = lab(hex1);
  const [l2, a2, b2] = lab(hex2);
  const cAvg = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const g = 0.5 * (1 - Math.sqrt(cAvg ** 7 / (cAvg ** 7 + 25 ** 7)));
  const c1 = Math.hypot(a1 * (1 + g), b1);
  const c2 = Math.hypot(a2 * (1 + g), b2);
  const h1 = (Math.atan2(b1, a1 * (1 + g)) / rad + 360) % 360;
  const h2 = (Math.atan2(b2, a2 * (1 + g)) / rad + 360) % 360;
  let dh = h2 - h1;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  const dL = l2 - l1;
  const dC = c2 - c1;
  const dH = 2 * Math.sqrt(c1 * c2) * Math.sin((dh / 2) * rad);
  const l = (l1 + l2) / 2;
  const c = (c1 + c2) / 2;
  const h = (Math.abs(h1 - h2) > 180 ? h1 + h2 + 360 : h1 + h2) / 2;
  const t =
    1 -
    0.17 * Math.cos((h - 30) * rad) +
    0.24 * Math.cos(2 * h * rad) +
    0.32 * Math.cos((3 * h + 6) * rad) -
    0.2 * Math.cos((4 * h - 63) * rad);
  const sL = 1 + (0.015 * (l - 50) ** 2) / Math.sqrt(20 + (l - 50) ** 2);
  const sC = 1 + 0.045 * c;
  const sH = 1 + 0.015 * c * t;
  const turn = -2 * Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((h - 275) / 25) ** 2)) * rad);
  return Math.sqrt((dL / sL) ** 2 + (dC / sC) ** 2 + (dH / sH) ** 2 + turn * (dC / sC) * (dH / sH));
}

describe('цвета режима «Цвета» (фича 005)', () => {
  const unique = UNIQUE_COLOR_IDS.map((id) => [id, light[`swatch-unique-${id}`]] as const);
  const classic = COLOR_IDS.map((id) => [id, light[`swatch-${id}`]] as const);

  it('у каждого цвета есть токен, в тёмной теме цвета те же', () => {
    for (const [id, hex] of [...unique, ...classic]) expect(hex, id).toMatch(/^#[0-9a-f]{6}$/);
    expect(Object.keys(dark).filter((name) => name.startsWith('swatch-'))).toEqual([]);
  });

  it('мера разницы верна на образцах', () => {
    expect(colorDifference('#000000', '#ffffff')).toBeCloseTo(100, 1);
    expect(colorDifference('#1e4fd8', '#1e4fd8')).toBe(0);
  });

  it.each([
    ['основные', 12, 28],
    ['все', 16, 25],
  ])('любые два уникальных цвета различаются: %s %i — ≥ %i (006 SC-002)', (_name, count, min) => {
    const colors = unique.slice(0, count);
    expect(colors).toHaveLength(count);
    const close = colors.flatMap(([a, x], i) =>
      colors.slice(i + 1).flatMap(([b, y]) => (colorDifference(x!, y!) < min ? [`${a} / ${b}`] : [])),
    );
    expect(close).toEqual([]);
  });

  it.each([
    ['light', light],
    ['dark', dark],
  ] as const)('%s: фона палитры нет среди цветов игры — разница ≥ 15 (SC-002)', (_name, theme) => {
    for (const [id, hex] of [...unique, ...classic]) {
      expect(colorDifference(theme.tray!, hex!), id).toBeGreaterThanOrEqual(15);
    }
  });
});
