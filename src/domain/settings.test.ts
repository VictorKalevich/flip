import { describe, expect, it } from 'vitest';
import { defaultSettings, detectLang, parseSettings } from './settings';

const ALL_TYPES = ['linear', 'quadratic', 'power', 'exponential', 'logarithmic', 'radical'];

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
  it('язык по системе, звук включён, набор «Животные», запоминание 15 с, 10 цветов, лишние и уникальные цвета, простые уравнения всех типов, лёгкое судоку', () => {
    expect(defaultSettings('ru-RU')).toEqual({ lang: 'ru', sound: true, cardSet: 'animals', memorizeSeconds: 15, colorCount: 10, extraColors: true, uniqueColors: true, equationLevel: 'easy', equationTypes: ALL_TYPES, sudokuLevel: 'easy' });
    expect(defaultSettings('en-GB')).toEqual({ lang: 'en', sound: true, cardSet: 'animals', memorizeSeconds: 15, colorCount: 10, extraColors: true, uniqueColors: true, equationLevel: 'easy', equationTypes: ALL_TYPES, sudokuLevel: 'easy' });
  });
});

describe('parseSettings', () => {
  it('читает сохранённые настройки', () => {
    expect(
      parseSettings('{"lang":"en","sound":false,"cardSet":"transport","memorizeSeconds":30,"colorCount":14,"extraColors":false,"uniqueColors":false}', 'ru-RU'),
    ).toMatchObject({
      lang: 'en',
      sound: false,
      cardSet: 'transport',
      memorizeSeconds: 30,
      colorCount: 14,
      extraColors: false,
      uniqueColors: false,
    });
  });

  it('данные до фич 004–009 (без настроек «Цветов», «Уравнений» и «Судоку») читаются без потерь', () => {
    expect(parseSettings('{"lang":"en","sound":false,"cardSet":"food"}', 'ru-RU')).toEqual({
      lang: 'en',
      sound: false,
      cardSet: 'food',
      memorizeSeconds: 15,
      colorCount: 10,
      extraColors: true,
      uniqueColors: true,
      equationLevel: 'easy',
      equationTypes: ALL_TYPES,
      sudokuLevel: 'easy',
    });
  });

  it.each([
    ['"easy"', 'easy'],
    ['"medium"', 'medium'],
    ['"hard"', 'hard'],
    ['"extreme"', 'extreme'],
    ['"insane"', 'insane'],
    ['"impossible"', 'impossible'],
    ['"nightmare"', 'easy'],
    ['4', 'easy'],
  ])('сложность судоку %s → %s (009 FR-002)', (saved, expected) => {
    expect(parseSettings(`{"sudokuLevel":${saved}}`, 'ru').sudokuLevel).toBe(expected);
  });

  it.each([
    ['["radical","linear"]', ['linear', 'radical']],
    ['["linear","sines","linear",5]', ['linear']],
    ['[]', ALL_TYPES],
    ['["sines"]', ALL_TYPES],
    ['"linear"', ALL_TYPES],
    ['null', ALL_TYPES],
  ])('типы уравнений %s (007 FR-002)', (saved, expected) => {
    expect(parseSettings(`{"equationTypes":${saved}}`, 'ru').equationTypes).toEqual(expected);
  });

  it.each([
    ['"easy"', 'easy'],
    ['"medium"', 'medium'],
    ['"hard"', 'hard'],
    ['"expert"', 'easy'],
    ['2', 'easy'],
  ])('сложность уравнений %s → %s (007 FR-002)', (saved, expected) => {
    expect(parseSettings(`{"equationLevel":${saved}}`, 'ru').equationLevel).toBe(expected);
  });

  it('неверное поле — умолчание только для него', () => {
    expect(parseSettings('{"lang":"de","sound":false,"cardSet":"food","memorizeSeconds":5,"colorCount":6,"extraColors":false,"uniqueColors":1}', 'ru-RU')).toMatchObject({
      lang: 'ru',
      sound: false,
      cardSet: 'food',
      memorizeSeconds: 5,
      colorCount: 6,
      extraColors: false,
      uniqueColors: true,
    });
    expect(parseSettings('{"lang":"en","sound":"yes","cardSet":"cats","memorizeSeconds":45,"colorCount":7,"extraColors":"no","uniqueColors":false}', 'ru-RU')).toMatchObject({
      lang: 'en',
      sound: true,
      cardSet: 'animals',
      memorizeSeconds: 15,
      colorCount: 10,
      extraColors: true,
      uniqueColors: false,
    });
  });

  it.each([null, '', 'garbage', '[]', 'null', '42'])('неверные данные %j — все умолчания (FR-021)', (raw) => {
    expect(parseSettings(raw, 'ru')).toEqual(defaultSettings('ru'));
  });
});
