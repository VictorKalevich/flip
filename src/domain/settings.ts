import { type CardSetId, isCardSetId } from './cardSets';
import {
  DEFAULT_COLOR_COUNT,
  DEFAULT_MEMORIZE_SECONDS,
  DEFAULT_RECALL_SECONDS,
  type RoundOptions,
  isColorCount,
  isMemorizeSeconds,
  isRecallSeconds,
} from './colorMemory';
import type { EquationOptions } from './equationGame';
import { EQUATION_LEVELS, EQUATION_TYPES } from './equations';
import type { GeometryOptions } from './geometry/geometryGame';
import { PLANE_TOPICS, SECTIONS, SOLID_TOPICS, VIEWS_TOPICS } from './geometry/problem';
import { MATCH_KINDS, type MatchKind } from './levels';
import { SUDOKU_LEVELS, type SudokuLevel } from './sudokuGenerator';

export type Lang = 'ru' | 'en';

/** «Как в системе» или выбор игрока (фича 011). */
export const THEMES = ['system', 'light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

/** Настройки режимов «Цвета», «Уравнения» и «Геометрия» — на экранах режимов (фичи 004–007, 018). */
export interface Settings extends RoundOptions, EquationOptions, GeometryOptions {
  /** Общие — на экране «Настройки» (фича 011). */
  lang: Lang;
  theme: Theme;
  sound: boolean;
  /** Не гасить экран во время игры. */
  keepAwake: boolean;
  /** Режим «Карточки» — на экране режима; matchKind и moveLimit — фича 012. */
  cardSet: CardSetId;
  matchKind: MatchKind;
  moveLimit: boolean;
  /** Режим «Цвета»: количество цветов меняется по результату (фича 013). */
  autoColorCount: boolean;
  /** Режим «Уравнения»: показывать и запоминать время (фича 015). */
  equationTimer: boolean;
  /** Режим «Геометрия»: то же для неё (фича 018). */
  geometryTimer: boolean;
  /** Режим «Судоку» — на экране режима (фича 009). */
  sudokuLevel: SudokuLevel;
  /** Кнопки «Подсказка» и «Проверить» в игре (фича 014). */
  sudokuHints: boolean;
  sudokuCheck: boolean;
}

/** Язык по умолчанию — по языку системы (FR-016). */
export function detectLang(systemLang: string | undefined): Lang {
  return systemLang?.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

/** Та же логика — в скрипте index.html, до первой отрисовки (themeScript.test.ts). */
export function resolveTheme(theme: Theme, systemDark: boolean): 'light' | 'dark' {
  if (theme === 'system') return systemDark ? 'dark' : 'light';
  return theme;
}

export function defaultSettings(systemLang: string | undefined): Settings {
  return {
    lang: detectLang(systemLang),
    theme: 'system',
    sound: true,
    keepAwake: false,
    cardSet: 'animals',
    matchKind: 'pairs',
    moveLimit: true,
    memorizeSeconds: DEFAULT_MEMORIZE_SECONDS,
    colorCount: DEFAULT_COLOR_COUNT,
    extraColors: true,
    uniqueColors: true,
    recallSeconds: DEFAULT_RECALL_SECONDS,
    reverseColors: false,
    repeatColors: false,
    autoColorCount: false,
    equationLevel: 'easy',
    equationTypes: EQUATION_TYPES,
    equationSeries: false,
    equationTimer: false,
    geometrySection: 'plane',
    geometryLevel: 'easy',
    planeTopics: PLANE_TOPICS,
    solidTopics: SOLID_TOPICS,
    viewsTopics: VIEWS_TOPICS,
    geometrySeries: false,
    geometryTimer: false,
    sudokuLevel: 'easy',
    sudokuHints: true,
    sudokuCheck: false,
  };
}

type Read<T> = (value: unknown) => T | undefined;

const flag: Read<boolean> = (value) => (typeof value === 'boolean' ? value : undefined);
const oneOf =
  <T>(options: readonly T[]): Read<T> =>
  (value) =>
    options.find((option) => option === value);
const when =
  <T>(is: (value: unknown) => value is T): Read<T> =>
  (value) =>
    is(value) ? value : undefined;
/** Известные значения в порядке списка; ни одного — умолчание. */
const someOf =
  <T>(options: readonly T[]): Read<readonly T[]> =>
  (value) => {
    const known = Array.isArray(value) ? options.filter((option) => value.includes(option)) : [];
    return known.length > 0 ? known : undefined;
  };

const READERS: { [K in keyof Settings]: Read<Settings[K]> } = {
  lang: oneOf<Lang>(['ru', 'en']),
  theme: oneOf(THEMES),
  sound: flag,
  keepAwake: flag,
  cardSet: when(isCardSetId),
  matchKind: oneOf(MATCH_KINDS),
  moveLimit: flag,
  memorizeSeconds: when(isMemorizeSeconds),
  colorCount: when(isColorCount),
  extraColors: flag,
  uniqueColors: flag,
  recallSeconds: when(isRecallSeconds),
  reverseColors: flag,
  repeatColors: flag,
  autoColorCount: flag,
  equationLevel: oneOf(EQUATION_LEVELS),
  equationTypes: someOf(EQUATION_TYPES),
  equationSeries: flag,
  equationTimer: flag,
  geometrySection: oneOf(SECTIONS),
  geometryLevel: oneOf(EQUATION_LEVELS),
  planeTopics: someOf(PLANE_TOPICS),
  solidTopics: someOf(SOLID_TOPICS),
  viewsTopics: someOf(VIEWS_TOPICS),
  geometrySeries: flag,
  geometryTimer: flag,
  sudokuLevel: oneOf(SUDOKU_LEVELS),
  sudokuHints: flag,
  sudokuCheck: flag,
};

/** Разбор сохранённых настроек (contracts/storage.md): неверное или отсутствующее поле — умолчание только для него. */
export function parseSettings(raw: string | null, systemLang: string | undefined): Settings {
  const defaults = defaultSettings(systemLang);
  let data: unknown;
  try {
    data = JSON.parse(raw ?? '');
  } catch {
    return defaults;
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return defaults;
  const saved = data as Record<string, unknown>;
  const entries = Object.entries(READERS).map(([key, read]) => [key, read(saved[key]) ?? defaults[key as keyof Settings]]);
  return Object.fromEntries(entries) as Settings;
}
