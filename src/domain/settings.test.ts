import { describe, expect, it } from 'vitest';
import { defaultSettings, detectLang, parseSettings } from './settings';

describe('detectLang', () => {
  it.each([
    ['ru-RU', 'ru'],
    ['ru', 'ru'],
    ['RU-ru', 'ru'],
    ['en-US', 'en'],
    ['uk-UA', 'en'],
    ['de', 'en'],
    ['', 'en'],
    [undefined, 'en'],
  ] as const)('%j → %s (FR-016)', (system, lang) => {
    expect(detectLang(system)).toBe(lang);
  });
});

describe('defaultSettings', () => {
  it('язык по системе, звук включён, набор «Животные»', () => {
    expect(defaultSettings('ru-RU')).toEqual({ lang: 'ru', sound: true, cardSet: 'animals' });
    expect(defaultSettings('en-GB')).toEqual({ lang: 'en', sound: true, cardSet: 'animals' });
  });
});

describe('parseSettings', () => {
  it('читает сохранённые настройки', () => {
    expect(parseSettings('{"lang":"en","sound":false,"cardSet":"transport"}', 'ru-RU')).toEqual({
      lang: 'en',
      sound: false,
      cardSet: 'transport',
    });
  });

  it('неверное поле — умолчание только для него', () => {
    expect(parseSettings('{"lang":"de","sound":false,"cardSet":"food"}', 'ru-RU')).toEqual({
      lang: 'ru',
      sound: false,
      cardSet: 'food',
    });
    expect(parseSettings('{"lang":"en","sound":"yes","cardSet":"cats"}', 'ru-RU')).toEqual({
      lang: 'en',
      sound: true,
      cardSet: 'animals',
    });
  });

  it.each([null, '', 'garbage', '[]', 'null', '42'])('неверные данные %j — все умолчания (FR-021)', (raw) => {
    expect(parseSettings(raw, 'ru')).toEqual(defaultSettings('ru'));
  });
});
