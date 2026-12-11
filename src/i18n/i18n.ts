import type { Lang } from '../domain/settings';
import { type Strings, en, ru } from './strings';

export type { Strings };

export function strings(lang: Lang): Strings {
  return lang === 'ru' ? ru : en;
}

/** Названия языков в переключателе — каждое на своём языке. */
export const LANG_NAMES: Record<Lang, string> = { ru: 'Русский', en: 'English' };
