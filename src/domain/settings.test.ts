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
  it('язык по системе, звук включён, набор «Животные», запоминание 15 с, лишние и уникальные цвета', () => {
    expect(defaultSettings('ru-RU')).toEqual({ lang: 'ru', sound: true, cardSet: 'animals', memorizeSeconds: 15, extraColors: true, uniqueColors: true });
    expect(defaultSettings('en-GB')).toEqual({ lang: 'en', sound: true, cardSet: 'animals', memorizeSeconds: 15, extraColors: true, uniqueColors: true });
  });
});

describe('parseSettings', () => {
  it('читает сохранённые настройки', () => {
    expect(
      parseSettings('{"lang":"en","sound":false,"cardSet":"transport","memorizeSeconds":30,"extraColors":false,"uniqueColors":false}', 'ru-RU'),
    ).toEqual({
      lang: 'en',
      sound: false,
      cardSet: 'transport',
      memorizeSeconds: 30,
      extraColors: false,
      uniqueColors: false,
    });
  });

  it('данные до фич 004 и 005 (без настроек «Цветов») читаются без потерь', () => {
    expect(parseSettings('{"lang":"en","sound":false,"cardSet":"food"}', 'ru-RU')).toEqual({
      lang: 'en',
      sound: false,
      cardSet: 'food',
      memorizeSeconds: 15,
      extraColors: true,
      uniqueColors: true,
    });
  });

  it('неверное поле — умолчание только для него', () => {
    expect(parseSettings('{"lang":"de","sound":false,"cardSet":"food","memorizeSeconds":5,"extraColors":false,"uniqueColors":1}', 'ru-RU')).toEqual({
      lang: 'ru',
      sound: false,
      cardSet: 'food',
      memorizeSeconds: 5,
      extraColors: false,
      uniqueColors: true,
    });
    expect(parseSettings('{"lang":"en","sound":"yes","cardSet":"cats","memorizeSeconds":45,"extraColors":"no","uniqueColors":false}', 'ru-RU')).toEqual({
      lang: 'en',
      sound: true,
      cardSet: 'animals',
      memorizeSeconds: 15,
      extraColors: true,
      uniqueColors: false,
    });
  });

  it.each([null, '', 'garbage', '[]', 'null', '42'])('неверные данные %j — все умолчания (FR-021)', (raw) => {
    expect(parseSettings(raw, 'ru')).toEqual(defaultSettings('ru'));
  });
});
