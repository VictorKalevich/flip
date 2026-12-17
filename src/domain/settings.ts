import { type CardSetId, isCardSetId } from './cardSets';
import { DEFAULT_MEMORIZE_SECONDS, type RoundOptions, isMemorizeSeconds } from './colorMemory';

export type Lang = 'ru' | 'en';

/** Настройки режима «Цвета» (`RoundOptions`) — на экране режима (фичи 004, 005). */
export interface Settings extends RoundOptions {
  /** Глобальные — на главном экране. */
  lang: Lang;
  sound: boolean;
  /** Режим «Карточки» — на экране режима. */
  cardSet: CardSetId;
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
    extraColors: true,
    uniqueColors: true,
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
  const { lang, sound, cardSet, memorizeSeconds, extraColors, uniqueColors } = data as Record<string, unknown>;
  return {
    lang: lang === 'ru' || lang === 'en' ? lang : defaults.lang,
    sound: typeof sound === 'boolean' ? sound : defaults.sound,
    cardSet: isCardSetId(cardSet) ? cardSet : defaults.cardSet,
    memorizeSeconds: isMemorizeSeconds(memorizeSeconds) ? memorizeSeconds : defaults.memorizeSeconds,
    extraColors: typeof extraColors === 'boolean' ? extraColors : defaults.extraColors,
    uniqueColors: typeof uniqueColors === 'boolean' ? uniqueColors : defaults.uniqueColors,
  };
}
