import { type CardSetId, isCardSetId } from './cardSets';
import {
  DEFAULT_COLOR_COUNT,
  DEFAULT_MEMORIZE_SECONDS,
  type RoundOptions,
  isColorCount,
  isMemorizeSeconds,
} from './colorMemory';
import type { EquationOptions } from './equationGame';
import { EQUATION_LEVELS, EQUATION_TYPES } from './equations';
import { SUDOKU_LEVELS, type SudokuLevel } from './sudokuGenerator';

export type Lang = 'ru' | 'en';

/** Настройки режимов «Цвета» (`RoundOptions`) и «Уравнения» (`EquationOptions`) — на экранах режимов (фичи 004–007). */
export interface Settings extends RoundOptions, EquationOptions {
  /** Глобальные — на главном экране. */
  lang: Lang;
  sound: boolean;
  /** Режим «Карточки» — на экране режима. */
  cardSet: CardSetId;
  /** Режим «Судоку» — на экране режима (фича 009). */
  sudokuLevel: SudokuLevel;
}

/** Язык по умолчанию — по языку системы (FR-016). */
export function detectLang(systemLang: string | undefined): Lang {
  return systemLang?.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

export function defaultSettings(systemLang: string | undefined): Settings {
  return {
    lang: detectLang(systemLang),
    sound: true,
    cardSet: 'animals',
    memorizeSeconds: DEFAULT_MEMORIZE_SECONDS,
    colorCount: DEFAULT_COLOR_COUNT,
    extraColors: true,
    uniqueColors: true,
    equationLevel: 'easy',
    equationTypes: EQUATION_TYPES,
    sudokuLevel: 'easy',
  };
}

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
  const { lang, sound, cardSet, memorizeSeconds, colorCount, extraColors, uniqueColors } = data as Record<string, unknown>;
  const { equationLevel, equationTypes, sudokuLevel } = data as Record<string, unknown>;
  const savedTypes = Array.isArray(equationTypes) ? EQUATION_TYPES.filter((t) => equationTypes.includes(t)) : [];
  return {
    lang: lang === 'ru' || lang === 'en' ? lang : defaults.lang,
    sound: typeof sound === 'boolean' ? sound : defaults.sound,
    cardSet: isCardSetId(cardSet) ? cardSet : defaults.cardSet,
    memorizeSeconds: isMemorizeSeconds(memorizeSeconds) ? memorizeSeconds : defaults.memorizeSeconds,
    colorCount: isColorCount(colorCount) ? colorCount : defaults.colorCount,
    extraColors: typeof extraColors === 'boolean' ? extraColors : defaults.extraColors,
    uniqueColors: typeof uniqueColors === 'boolean' ? uniqueColors : defaults.uniqueColors,
    equationLevel: EQUATION_LEVELS.find((level) => level === equationLevel) ?? defaults.equationLevel,
    equationTypes: savedTypes.length > 0 ? savedTypes : defaults.equationTypes,
    sudokuLevel: SUDOKU_LEVELS.find((level) => level === sudokuLevel) ?? defaults.sudokuLevel,
  };
}
