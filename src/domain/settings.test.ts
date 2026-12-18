import { describe, expect, it } from 'vitest';
import { defaultSettings, detectLang, parseSettings, resolveTheme } from './settings';

const OLD_TYPES = ['linear', 'quadratic', 'power', 'exponential', 'logarithmic', 'radical'];
const ALL_TYPES = [...OLD_TYPES, 'modulus', 'rational', 'system'];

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
  it('язык и тема по системе, звук включён, экран гаснет; у игр — свои умолчания', () => {
    expect(defaultSettings('ru-RU')).toEqual({
      lang: 'ru',
      theme: 'system',
      sound: true,
      keepAwake: false,
      cardSet: 'animals',
      matchKind: 'pairs',
      moveLimit: true,
      memorizeSeconds: 15,
      colorCount: 10,
      extraColors: true,
      uniqueColors: true,
      recallSeconds: 60,
      reverseColors: false,
      repeatColors: false,
      autoColorCount: false,
      equationLevel: 'easy',
      equationTypes: ALL_TYPES,
      equationSeries: false,
      equationTimer: false,
      geometrySection: 'plane',
      geometryLevel: 'easy',
      planeTopics: ['angles', 'triangles', 'similarity', 'circle', 'area', 'trigonometry'],
      solidTopics: ['polyhedra', 'revolution', 'spatial', 'sections'],
      viewsTopics: ['cubes', 'epure'],
      geometrySeries: false,
      geometryTimer: false,
      sudokuLevel: 'easy',
      sudokuHints: true,
      sudokuCheck: false,
    });
    expect(defaultSettings('en-GB')).toEqual({ ...defaultSettings('ru-RU'), lang: 'en' });
  });
});

describe('resolveTheme (011 FR-003)', () => {
  it.each([
    ['system', false, 'light'],
    ['system', true, 'dark'],
    ['light', true, 'light'],
    ['light', false, 'light'],
    ['dark', false, 'dark'],
    ['dark', true, 'dark'],
  ] as const)('%s, тёмная система: %s → %s', (theme, systemDark, expected) => {
    expect(resolveTheme(theme, systemDark)).toBe(expected);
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

  it('данные прежних версий (без настроек новых фич) читаются без потерь', () => {
    expect(parseSettings('{"lang":"en","sound":false,"cardSet":"food"}', 'ru-RU')).toEqual({
      ...defaultSettings('en'),
      sound: false,
      cardSet: 'food',
    });
  });

  it.each([
    ['"light"', 'light'],
    ['"dark"', 'dark'],
    ['"system"', 'system'],
    ['"sepia"', 'system'],
    ['true', 'system'],
  ])('тема %s → %s (011 FR-003)', (saved, expected) => {
    expect(parseSettings(`{"theme":${saved}}`, 'ru').theme).toBe(expected);
  });

  it.each([
    ['true', true],
    ['false', false],
    ['"yes"', false],
  ])('«Не гасить экран» %s → %s (011 FR-004)', (saved, expected) => {
    expect(parseSettings(`{"keepAwake":${saved}}`, 'ru').keepAwake).toBe(expected);
  });

  it('серия и время «Уравнений»; список типов прежней версии не меняется (015)', () => {
    expect(parseSettings('{"equationSeries":true,"equationTimer":true}', 'ru')).toMatchObject({ equationSeries: true, equationTimer: true });
    expect(parseSettings('{"equationSeries":10,"equationTimer":"on"}', 'ru')).toMatchObject({ equationSeries: false, equationTimer: false });
    expect(parseSettings(JSON.stringify({ equationTypes: OLD_TYPES }), 'ru').equationTypes).toEqual(OLD_TYPES);
  });

  it('«Геометрия»: темы, сложность, серия, время; повреждённое — умолчание (018)', () => {
    const saved = { planeTopics: ['circle', 'cubes', 'area'], geometryLevel: 'hard', geometrySeries: true, geometryTimer: true };
    expect(parseSettings(JSON.stringify(saved), 'ru')).toMatchObject({ ...saved, planeTopics: ['circle', 'area'] });
    const broken = parseSettings('{"planeTopics":[],"geometryLevel":"expert","geometrySeries":1}', 'ru');
    expect(broken).toMatchObject({ planeTopics: defaultSettings('ru').planeTopics, geometryLevel: 'easy', geometrySeries: false });
  });

  it('раздел «Геометрии» и темы «3D» (019 FR-007)', () => {
    expect(parseSettings('{"geometrySection":"solid","solidTopics":["sections","x"]}', 'ru')).toMatchObject({
      geometrySection: 'solid',
      solidTopics: ['sections'],
    });
    expect(parseSettings('{"geometrySection":"cubes"}', 'ru').geometrySection).toBe('plane');
  });

  it('раздел «Черчение» и его темы (020 FR-001)', () => {
    expect(parseSettings('{"geometrySection":"views","viewsTopics":["epure","x"]}', 'ru')).toMatchObject({
      geometrySection: 'views',
      viewsTopics: ['epure'],
    });
    expect(parseSettings('{"viewsTopics":[]}', 'ru').viewsTopics).toEqual(['cubes', 'epure']);
  });

  it('подсказки и проверка в «Судоку» (014 FR-007)', () => {
    expect(parseSettings('{"sudokuHints":false,"sudokuCheck":true}', 'ru')).toMatchObject({ sudokuHints: false, sudokuCheck: true });
    expect(parseSettings('{"sudokuHints":0,"sudokuCheck":1}', 'ru')).toMatchObject({ sudokuHints: true, sudokuCheck: false });
  });

  it('время ответа и задания «Цветов» (013)', () => {
    const saved = { recallSeconds: 0, reverseColors: true, repeatColors: true, autoColorCount: true };
    expect(parseSettings(JSON.stringify(saved), 'ru')).toMatchObject(saved);
    expect(parseSettings('{"recallSeconds":45,"reverseColors":1,"repeatColors":"yes","autoColorCount":null}', 'ru')).toMatchObject({
      recallSeconds: 60,
      reverseColors: false,
      repeatColors: false,
      autoColorCount: false,
    });
  });

  it('пары или тройки и лимит ходов (012 FR-005, FR-006)', () => {
    expect(parseSettings('{"matchKind":"triples","moveLimit":false}', 'ru')).toMatchObject({ matchKind: 'triples', moveLimit: false });
    expect(parseSettings('{"matchKind":3,"moveLimit":"no"}', 'ru')).toMatchObject({ matchKind: 'pairs', moveLimit: true });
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
