import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CARD_SETS } from '../../domain/cardSets';
import { type CardsField, type FieldOptions, newField } from '../../domain/cardsField';
import { MEMORIZE_MS, check, newRound, placeColor, tapSlot, tick } from '../../domain/colorMemory';
import { type DailyStart, type DailyTask, dailyRng } from '../../domain/daily';
import {
  type EquationGame,
  isLast,
  newEquationGame,
  nextEquation,
  previousEquation,
  seriesViews,
  toggleAnswer,
} from '../../domain/equationGame';
import type { LevelSummary } from '../../domain/equationStats';
import { EQUATION_EXAMPLES, EQUATION_LEVELS, EQUATION_TYPES, type Equation, generateEquation } from '../../domain/equations';
import { X, log, num, plus, pow, ratio, root, times, tokens } from '../../domain/mathExpr';
import { flip, newGame } from '../../domain/memoryGame';
import { NO_RESULTS, addResult as addTo } from '../../domain/results';
import { mulberry32 } from '../../domain/rng';
import type { Settings } from '../../domain/settings';
import {
  type SudokuGame,
  addTime,
  enterDigit,
  fillNotes,
  fork,
  newSudokuGame,
  openHint,
  revealAnswer,
  setColor,
  toggleNote,
  undo,
  withHelp,
  wrongCells,
} from '../../domain/sudokuGame';
import { type SudokuLevel, generateSudoku, runSearch, searchSudoku } from '../../domain/sudokuGenerator';
import { CELLS, parseDigits } from '../../domain/sudokuGrid';
import { type Hint, type HintStep, findHint } from '../../domain/sudokuHints';
import { TECHNIQUES } from '../../domain/sudokuLogic';
import { addPlayed, addResult, emptyStats } from '../../domain/sudokuStats';
import { en, ru } from '../../i18n/strings';
import { CardsResult } from '../components/CardsResult';
import { Celebration } from '../components/Celebration';
import { ColorsResultHead, type RoundOutcome } from '../components/ColorsResultHead';
import { EquationSteps } from '../components/EquationSteps';
import { MathView } from '../components/MathView';
import { MemoryCard } from '../components/MemoryCard';
import { SeriesSummary } from '../components/SeriesSummary';
import { SudokuBoard } from '../components/SudokuBoard';
import { SudokuHint } from '../components/SudokuHint';
import { SudokuKeypad } from '../components/SudokuKeypad';
import { SudokuResult } from '../components/SudokuResult';
import { CardsModeScreen } from './CardsModeScreen';
import { CardsScreen } from './CardsScreen';
import { ColorsModeScreen } from './ColorsModeScreen';
import { ColorsScreen } from './ColorsScreen';
import { EquationsModeScreen } from './EquationsModeScreen';
import { EquationsScreen } from './EquationsScreen';
import { DailyScreen } from './DailyScreen';
import { type DailyTile, HomeScreen, type UnfinishedGame } from './HomeScreen';
import { SettingsScreen } from './SettingsScreen';
import { SudokuModeScreen } from './SudokuModeScreen';
import { SudokuScreen } from './SudokuScreen';
import { SudokuSearchScreen } from './SudokuSearchScreen';

const noop = () => undefined;

const SETTINGS: Settings = {
  lang: 'ru',
  theme: 'system',
  sound: true,
  keepAwake: false,
  cardSet: 'food',
  matchKind: 'pairs',
  moveLimit: true,
  memorizeSeconds: 30,
  colorCount: 10,
  extraColors: true,
  uniqueColors: true,
  recallSeconds: 60,
  reverseColors: false,
  repeatColors: false,
  autoColorCount: false,
  equationLevel: 'medium',
  equationTypes: EQUATION_TYPES,
  equationSeries: false,
  equationTimer: false,
  sudokuLevel: 'hard',
  sudokuHints: true,
  sudokuCheck: false,
};

describe('HomeScreen (004 FR-001)', () => {
  const render = (
    level: number,
    s = ru,
    patch: Partial<Settings> = {},
    sudokuBest: number | null = null,
    unfinished: UnfinishedGame | null = null,
    daily: DailyTile = { task: { game: 'sudoku', level: 'medium' }, status: 'new', streak: 0 },
  ) =>
    renderToStaticMarkup(
      <HomeScreen
        s={s}
        settings={{ ...SETTINGS, lang: s === ru ? 'ru' : 'en', ...patch }}
        progress={{ pairs: { level, current: level }, triples: { level: 10, current: 10 } }}
        sudokuBest={sudokuBest}
        unfinished={unfinished}
        daily={daily}
        onResume={noop}
        onOpenDaily={noop}
        onOpenSettings={noop}
        onOpenSudoku={noop}
        onOpenCards={noop}
        onOpenColors={noop}
        onOpenEquations={noop}
      />,
    );

  it('общие настройки — за значком, на самом экране их нет (011 FR-001, FR-002)', () => {
    const html = render(3);
    expect(html).toContain('class="icon-btn" aria-label="Настройки"');
    for (const label of ['Язык', 'Звук', 'Тренируем память', 'role="switch"']) expect(html).not.toContain(label);
  });

  it('«Продолжить» называет незаконченную игру; без неё кнопки нет (011 FR-005)', () => {
    expect(render(3)).not.toContain('Продолжить');
    const sudoku = render(3, ru, {}, null, { game: 'sudoku', level: 'extreme', elapsedMs: 754_999 });
    expect(sudoku).toContain('<span>Продолжить</span><span class="btn__note">Судоку · Экстрим · 12:34</span>');
    expect(sudoku.indexOf('Продолжить')).toBeLessThan(sudoku.indexOf('mode-tile'));
    expect(render(3, en, {}, null, { game: 'cards', level: 4 })).toContain('>Cards · Level 4<');
  });

  describe('«Задание дня» (016)', () => {
    const tile = (daily: DailyTile) => {
      const html = render(3, ru, {}, null, null, daily);
      expect(html.indexOf('>Задание дня<')).toBeLessThan(html.indexOf('>Игры<'));
      return /Задание дня<\/span><span class="mode-tile__text">([^<]*)<\/span>(?:<span class="badge">([^<]*)<)?/.exec(html)!.slice(1);
    };

    it('называет игру (FR-001)', () => {
      const tasks: DailyTask[] = [
        { game: 'sudoku', level: 'hard' },
        { game: 'cards', kind: 'pairs', level: 5, cardSet: 'food' },
        { game: 'cards', kind: 'triples', level: 5, cardSet: 'food' },
        { game: 'colors' },
        { game: 'equations' },
      ];
      expect(tasks.map((task) => tile({ task, status: 'new', streak: 0 })[0])).toEqual([
        'Судоку · Сложный',
        'Карточки · 36 карточек',
        'Карточки · Тройки',
        'Цвета · 10 цветов',
        'Уравнения · 10 задач',
      ]);
    });

    it('начато, выполнено и сколько дней подряд (US2)', () => {
      const task: DailyTask = { game: 'colors' };
      expect(tile({ task, status: 'new', streak: 0 })[1]).toBeUndefined();
      expect(tile({ task, status: 'new', streak: 1 })[1]).toBe('1 день подряд');
      expect(tile({ task, status: 'started', streak: 0 })[1]).toBe('Начато');
      expect(tile({ task, status: 'started', streak: 3 })[1]).toBe('Начато · 3 дня подряд');
      expect(tile({ task, status: 'done', streak: 11 })[1]).toBe('Выполнено · 11 дней подряд');
    });
  });

  it('настроек режимов на главном нет', () => {
    const html = render(3);
    expect(html).not.toContain('set-tile');
    expect(html).not.toContain('Картинки');
    expect(html).not.toContain('Начать с 1-го уровня');
    expect(html).not.toContain('Время на запоминание');
  });

  it('плитки режимов с уровнем и временем запоминания (004 FR-008)', () => {
    const html = render(3);
    expect(html.match(/class="panel mode-tile"/g)).toHaveLength(5);
    expect(html).toContain('Уровень 3 · 24 карточки');
    expect(html).toContain('Показ 30 с · ответ 1 мин');
    expect(render(3, ru, { recallSeconds: 30 })).toContain('Показ 30 с · ответ 30 с');
    expect(render(3, ru, { recallSeconds: 0 })).toContain('Показ 30 с · ответ не спеша');
    expect(html).toContain('Запомни полоску из 10 цветов');
    expect(render(3, en, { colorCount: 14 })).toContain('Remember a strip of 14 colors');
  });

  it('«Карточки»: тройки — свой уровень; с лимитом — сколько ходов (012)', () => {
    expect(render(3)).toContain('>Найди все пары<');
    const triples = render(3, ru, { matchKind: 'triples' });
    expect(triples).toContain('>Найди все тройки<');
    expect(triples).toContain('Уровень 10 · до 138 ходов');
    expect(render(3, ru, { matchKind: 'triples', moveLimit: false })).toContain('Уровень 10 · 48 карточек');
  });

  it('«Судоку» — первая игра, с уровнем и его лучшим временем (009 FR-001)', () => {
    const html = render(3);
    expect(html.indexOf('>Игры<')).toBeLessThan(html.indexOf('>Судоку<'));
    expect(html.indexOf('>Судоку<')).toBeLessThan(html.indexOf('>Карточки<'));
    expect(html).toContain('class="badge">Сложный<');
    expect(render(3, ru, {}, 605)).toContain('class="badge">Сложный · лучшее 10:05<');
    expect(render(3, en, { sudokuLevel: 'extreme' })).toContain('class="badge">Extreme<');
  });

  it('«Уравнения» — под «Цветами», с выбранной сложностью (007 FR-001)', () => {
    const html = render(3);
    expect(html.indexOf('>Уравнения<')).toBeGreaterThan(html.indexOf('>Цвета<'));
    expect(html).toContain('Средние · без времени');
    expect(render(3, ru, { equationTimer: true })).toContain('Средние · на время');
    expect(render(3, en, { equationLevel: 'hard' })).toContain('Hard · no timer');
  });

  it('английский интерфейс', () => {
    const html = render(1, en);
    expect(html).toContain('Level 1 · 16 cards');
    expect(html).toContain('Games');
    expect(html).not.toContain('Настройки');
  });
});

describe('DailyScreen (016)', () => {
  const render = (day: string, start: DailyStart | null = null, patch: Partial<Settings> = {}) =>
    renderToStaticMarkup(
      <DailyScreen
        s={ru}
        settings={{ ...SETTINGS, ...patch }}
        day={day}
        start={start}
        streak={3}
        onProgress={noop}
        onDone={() => 3}
        onExit={noop}
      />,
    );
  const cell = (html: string) => [...html.matchAll(/class="sudoku__cell"[^>]*>(\d?)/g)].map((m) => m[1]).join('');

  it('судоку дня — одно и то же при каждом открытии; начатое продолжается (US1)', () => {
    const html = render('2026-12-15');
    expect(html).toContain('>Лёгкий<');
    expect(cell(html)).toBe(cell(render('2026-12-15')));
    expect(cell(html)).not.toBe(cell(render('2026-12-22')));
    const puzzle = newSudokuGame(generateSudoku('easy', dailyRng('2026-12-15')));
    const empty = puzzle.values.indexOf(0);
    const started = enterDigit(puzzle, empty, puzzle.solution[empty]!);
    expect(cell(render('2026-12-15', { day: '2026-12-15', sudoku: started }))).toHaveLength(cell(html).length + 1);
  });

  it('после «Ответа» — только «В меню»', () => {
    const puzzle = newSudokuGame(generateSudoku('easy', dailyRng('2026-12-15')));
    const html = render('2026-12-15', { day: '2026-12-15', sudoku: revealAnswer(puzzle) });
    expect(html).toContain('>В меню<');
    expect(html).not.toContain('Новая игра');
  });

  it('«Карточки»: 6×6 парами или тройки, без лимита', () => {
    expect(render('2026-12-14')).toContain('Ходы 0 · Пары 0 / 18');
    expect(render('2026-12-20')).toContain('Ходы 0 · Тройки 0 / 10');
  });

  it('«Цвета» — одна и та же полоска', () => {
    const strip = (html: string) => [...html.matchAll(/aria-label="\d+: ([^"]*)"/g)].map((m) => m[1]);
    expect(strip(render('2026-12-16'))).toHaveLength(10);
    expect(strip(render('2026-12-16'))).toEqual(strip(render('2026-12-16', null, { colorCount: 6 })));
  });

  it('«Уравнения» — серия выбранной сложности, с того места, где остановились', () => {
    expect(render('2026-12-18')).toContain('Средние · 1 из 10');
    expect(render('2026-12-18', { day: '2026-12-18', solved: 4 })).toContain('Средние · 5 из 10');
    expect(render('2026-12-18', { day: '2026-12-18', solved: 10 })).toContain('Средние · 10 из 10');
    expect(render('2026-12-18', null, { equationTypes: [] })).toContain('1 из 10');
  });
});

describe('итог задания дня (016 US2)', () => {
  it('окно без второй кнопки', () => {
    const html = renderToStaticMarkup(
      <Celebration title={ru.dailyDone} lines={['Судоку · Средний · 12:34', ru.daysInRow(3)]} actionLabel={ru.toMenu} balloons s={ru} onAction={noop} />,
    );
    expect(html).toContain('Задание выполнено!');
    expect(html).toContain('12:34<br/>3 дня подряд');
    expect(html.match(/<button/g)).toHaveLength(1);
  });

  it('итог серии: строка о задании вместо «Ещё 10»', () => {
    const html = renderToStaticMarkup(<SeriesSummary views={[]} timed={false} note="Задание выполнено · 3 дня подряд" s={ru} onMenu={noop} />);
    expect(html).toContain('Задание выполнено · 3 дня подряд');
    expect(html).not.toContain('Ещё');
    expect(html).toContain('class="btn btn--primary">В меню<');
  });

  it('«Цвета»: строка под оценкой', () => {
    const outcome = { best: null, next: null, note: 'Задание выполнено · 3 дня подряд' };
    const html = renderToStaticMarkup(<ColorsResultHead correct={7} total={10} practice={false} outcome={outcome} s={ru} />);
    expect(html).toContain('class="result-head__note">Задание выполнено · 3 дня подряд<');
  });
});

describe('SettingsScreen (011)', () => {
  const render = (patch: Partial<Settings> = {}, canKeepAwake = true) =>
    renderToStaticMarkup(
      <SettingsScreen s={ru} settings={{ ...SETTINGS, ...patch }} canKeepAwake={canKeepAwake} onSettingsChange={noop} onBack={noop} />,
    );

  it('язык, тема, звук и «Не гасить экран»; «Назад» — в меню (FR-001)', () => {
    const html = render();
    expect(html).toContain('class="topbar__title">Настройки<');
    expect(html).toContain('aria-label="В меню"');
    const order = ['>Язык<', '>Тема<', '>Звук<', '>Не гасить экран<'].map((label) => html.indexOf(label));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order[0]).toBeGreaterThan(0);
  });

  it('выбранная тема отмечена (FR-003)', () => {
    expect(render()).toContain('aria-pressed="true">Системная<');
    const dark = render({ theme: 'dark' });
    expect(dark).toContain('aria-pressed="true">Тёмная<');
    for (const label of ['Системная', 'Светлая']) expect(dark).toContain(`aria-pressed="false">${label}<`);
  });

  it('«Не гасить экран» изначально выключено (FR-004)', () => {
    const html = render();
    expect(html).toMatch(/aria-checked="false" aria-labelledby="keep-awake-label"/);
    expect(html).toContain('Во время игры');
    expect(render({ keepAwake: true })).toMatch(/aria-checked="true" aria-labelledby="keep-awake-label"/);
  });

  it('резервная копия: сохранить и восстановить (017)', () => {
    const html = render();
    expect(html).toContain('>Резервная копия<');
    expect(html).toContain('class="btn">Сохранить копию<');
    expect(html).toContain('class="btn">Восстановить из копии<');
    expect(html).toMatch(/<input[^>]*type="file"[^>]*accept="application\/json,.json"/);
    expect(html.indexOf('Не гасить экран')).toBeLessThan(html.indexOf('Резервная копия'));
  });

  it('браузер не умеет — переключатель выключен и недоступен, причина названа (US3, сценарий 4)', () => {
    const html = render({ keepAwake: true }, false);
    expect(html).toMatch(/aria-checked="false" aria-labelledby="keep-awake-label"[^>]* disabled=""/);
    expect(html).toContain('Этот браузер так не умеет');
  });
});

describe('CardsModeScreen (004 FR-003, 012)', () => {
  const render = (patch: Partial<Parameters<typeof CardsModeScreen>[0]> = {}, settings: Partial<Settings> = {}) =>
    renderToStaticMarkup(
      <CardsModeScreen
        s={patch.s ?? ru}
        settings={{ ...SETTINGS, ...settings }}
        levels={{ level: 3, current: 3 }}
        results={NO_RESULTS}
        resumable={false}
        onSettingsChange={noop}
        onLevelChange={noop}
        onPlay={noop}
        onBack={noop}
        {...patch}
      />,
    );

  it('выбор картинок, «Играть»', () => {
    const html = render();
    expect(html).toContain('Настройки режима');
    expect(html.match(/class="set-tile"/g)).toHaveLength(CARD_SETS.length);
    expect(html).toMatch(/aria-pressed="true"><span class="set-tile__preview"[^>]*>(?:<span>[^<]*<\/span>)*<\/span><span class="set-tile__name">Вкусное/);
    expect(html).toContain('>Играть<');
    expect(html).toContain('aria-label="В меню"');
  });

  it('начатое поле — «Продолжить»', () => {
    expect(render({ resumable: true })).toContain('>Продолжить<');
  });

  it('уровень — из открытых, у каждого видно поле или лимит (012 US3)', () => {
    const html = render({ levels: { level: 9, current: 2 } });
    const options = [...html.matchAll(/<option[^>]*>([^<]*)</g)].map((m) => m[1]);
    expect(options).toHaveLength(9);
    expect(options[1]).toBe('2 · 20 карточек');
    expect(options[8]).toBe('9 · до 92 ходов');
    expect(html).toMatch(/<option value="2" selected="">/);
    expect(html).toMatch(/<select[^>]* aria-labelledby="level-label"/);
    expect(render({ levels: { level: 9, current: 2 } }, { moveLimit: false })).toContain('>9 · 48 карточек<');
  });

  it('пары или тройки, лимит ходов (012 US4, US5)', () => {
    const html = render();
    expect(html).toContain('aria-pressed="true">Пары<');
    expect(html).toContain('aria-pressed="false">Тройки<');
    expect(html).toContain('Открывай по две карточки');
    expect(html).toMatch(/aria-checked="true" aria-labelledby="move-limit-label"/);
    expect(html).toContain('С 8-го уровня');
    const triples = render({}, { matchKind: 'triples' });
    expect(triples).toContain('Открывай по три карточки');
    expect(triples).toContain('С 9-го уровня');
  });

  it('статистика выбранного уровня (012 US2)', () => {
    const values = (html: string) => [...html.matchAll(/class="stats__value">([^<]*)</g)].map((m) => m[1]);
    const results = [14, 12].reduce((all, moves) => addTo(all, moves, 'less'), NO_RESULTS);
    const html = render({ results });
    expect(html).toContain('Статистика: Уровень 3');
    expect(values(html)).toEqual(['2', '12', '13']);
    expect(html).toContain('Последние: 12, 14');
    expect(values(render())).toEqual(['0', '—', '—']);
    expect(render()).not.toContain('Последние');
  });

  it('буквы — алфавита интерфейса', () => {
    expect(render()).toContain('<span>Б</span>');
    expect(render({ s: en }, { lang: 'en' })).toContain('<span>B</span>');
  });
});

describe('CardsScreen (012)', () => {
  const field = (patch: Partial<FieldOptions> = {}) =>
    newField({ kind: 'pairs', level: 1, cardSet: 'food', moveLimit: true, ...patch }, mulberry32(3));
  const render = (f: CardsField) =>
    renderToStaticMarkup(
      <CardsScreen
        session={{ id: 1, ...f }}
        s={ru}
        lang="ru"
        soundOn={false}
        best={null}
        next=""
        onGameChange={noop}
        onWin={noop}
        onRestart={noop}
        onNext={noop}
        onBack={noop}
        onMenu={noop}
      />,
    );

  it('в шапке — уровень, ходы и найденное; с лимитом — сколько из скольких', () => {
    expect(render(field())).toContain('class="topbar__title">Уровень 1<');
    expect(render(field())).toContain('>Ходы 0 · Пары 0 / 8<');
    expect(render(field({ level: 9 }))).toContain('>Ходы 0 / 92 · Пары 0 / 24<');
    expect(render(field({ kind: 'triples' }))).toContain('>Ходы 0 · Тройки 0 / 4<');
  });
});

describe('CardsResult (012 US2, US4)', () => {
  const won = (moves: number): CardsField => {
    const f = newField({ kind: 'pairs', level: 3, cardSet: 'food', moveLimit: true }, mulberry32(3));
    return { ...f, game: { ...f.game, moves, found: f.game.total } };
  };
  const render = (f: CardsField, best: number | null) =>
    renderToStaticMarkup(
      <CardsResult field={f} best={best} next="30 карточек" s={ru} onNext={noop} onRetry={noop} onMenu={noop} />,
    );

  it('первый раз — ходы и что дальше', () => {
    const html = render(won(20), null);
    expect(html).toContain('Уровень 3 пройден!');
    expect(html).toContain('Ходов: 20<br/>Дальше: 30 карточек');
    expect(html).toContain('Следующий уровень');
    expect(html).toContain('class="balloon"');
  });

  it('не лучше прежнего — лучший результат', () => {
    expect(render(won(20), 18)).toContain('Ходов: 20<br/>Лучший результат: 18<br/>Дальше: 30 карточек');
  });

  it('меньше ходов — «Лучший результат!» и на сколько', () => {
    const html = render(won(16), 18);
    expect(html).toContain('Лучший результат!');
    expect(html).toContain('Уровень 3 · ходов: 16<br/>Было 18, меньше на 2<br/>Дальше: 30 карточек');
  });

  it('ходы закончились — без кубка и шариков, «Ещё раз»', () => {
    const f = newField({ kind: 'pairs', level: 8, cardSet: 'food', moveLimit: true }, mulberry32(3));
    const html = render({ ...f, game: { ...f.game, moves: 96, found: 10 } }, null);
    expect(html).toContain('Ходы закончились');
    expect(html).toContain('Найдено: 10 из 24');
    expect(html).toContain('>Ещё раз<');
    expect(html).not.toContain('celebration__trophy');
    expect(html).not.toContain('class="balloon"');
  });
});

describe('ColorsModeScreen (004 FR-005, 005 FR-001)', () => {
  const render = (settings = SETTINGS, s = ru, results = NO_RESULTS) =>
    renderToStaticMarkup(
      <ColorsModeScreen s={s} settings={settings} results={results} onSettingsChange={noop} onStart={noop} onBack={noop} />,
    );

  it('время на запоминание 5–30 с, выбранное отмечено, «Начать»', () => {
    const html = render();
    expect(html).toContain('Время на запоминание');
    for (const n of [5, 10, 15, 20, 30]) expect(html).toContain(`>${n} с<`);
    expect(html).toContain('aria-pressed="true">30 с<');
    expect(html).not.toContain('>60 с<');
    expect(html).toContain('>Начать<');
  });

  it('количество цветов 6–14, выбранное отмечено и названо в описании (006 FR-001, FR-007)', () => {
    const html = render({ ...SETTINGS, colorCount: 12 });
    expect(html).toContain('Количество цветов');
    for (const n of [6, 8, 10, 14]) expect(html).toContain(`aria-pressed="false">${n}<`);
    expect(html).toContain('aria-pressed="true">12<');
    expect(html).toContain('Запомни полоску из 12 цветов');
    expect(html.match(/class="segmented__item"/g)).toHaveLength(14);
  });

  it('время на ответ, изначально минута (013 FR-003)', () => {
    const html = render();
    expect(html).toContain('Время на ответ');
    expect(html).toContain('aria-pressed="true">1 мин<');
    for (const label of ['30 с', '2 мин', 'Любое']) expect(html).toContain(`>${label}<`);
    expect(render({ ...SETTINGS, recallSeconds: 0 })).toContain('aria-pressed="true">Любое<');
  });

  it('автоматическая сложность и задания — изначально выключены (013 FR-004, FR-005)', () => {
    const html = render();
    for (const id of ['auto-count', 'reverse-colors', 'repeat-colors'])
      expect(html).toMatch(new RegExp(`aria-checked="false" aria-labelledby="${id}-label"`));
    expect(html).toContain('Всё верно — цветов больше');
    expect(html).toContain('расставь их по порядку');
    const reversed = render({ ...SETTINGS, reverseColors: true });
    expect(reversed).toContain('расставь их в обратном порядке');
    expect(reversed).toMatch(/aria-checked="true" aria-labelledby="reverse-colors-label"/);
  });

  it('статистика этих настроек (013 US2)', () => {
    const values = (html: string) => [...html.matchAll(/class="stats__value">([^<]*)</g)].map((m) => m[1]);
    const html = render(SETTINGS, ru, [7, 10, 9].reduce((all, n) => addTo(all, n, 'more'), NO_RESULTS));
    expect(html).toContain('Статистика: эти настройки');
    expect(values(html)).toEqual(['3', '10', '8,7']);
    expect(html).toContain('Последние: 9, 10, 7');
    expect(values(render())).toEqual(['0', '—', '—']);
  });

  it('переключатели «Лишние цвета» и «Использовать уникальные цвета»', () => {
    const html = render({ ...SETTINGS, extraColors: false });
    expect(html).toContain('>Лишние цвета<');
    expect(html).toContain('>Использовать уникальные цвета<');
    expect(html).toMatch(/aria-checked="false" aria-labelledby="extra-colors-label"/);
    expect(html).toMatch(/aria-checked="true" aria-labelledby="unique-colors-label"/);
    expect(render(SETTINGS, en)).toContain('>Use distinct colors<');
  });
});

describe('MemoryCard — подписи для VoiceOver (FR-020)', () => {
  const game = newGame({ groups: 2, groupSize: 2, images: 30, moveLimit: null }, mulberry32(1));
  const render = (g = game, index = 0, miss = false) =>
    renderToStaticMarkup(
      <MemoryCard index={index} total={4} card={g.cards[index]!} image="🦊" miss={miss} s={ru} onFlip={noop} />,
    );

  it('закрытая', () => {
    const html = render();
    expect(html).toContain('aria-label="Карточка 1 из 4, закрыта"');
    expect(html).toContain('data-state="down"');
    expect(html).toContain('aria-disabled="false"');
  });

  it('открытая', () => {
    const html = render(flip(game, 0));
    expect(html).toContain('aria-label="Карточка 1: 🦊"');
    expect(html).toContain('aria-disabled="true"');
  });

  it('несовпавшая доступна для нажатия — закрывает пару (FR-006)', () => {
    expect(render(flip(game, 0), 0, true)).toContain('aria-disabled="false"');
  });
});

describe('ColorsScreen (002)', () => {
  const T0 = 5_000_000;
  const round = newRound(mulberry32(4), T0);
  const render = (r = round, now = T0 + 2000) =>
    renderToStaticMarkup(
      <ColorsScreen
        s={ru}
        soundOn={false}
        options={SETTINGS}
        onResult={() => ({ best: null, next: null })}
        onBack={noop}
        onMenu={noop}
        initialRound={r}
        initialNow={now}
      />,
    );

  it('показ: пример с номерами, неактивная палитра, отсчёт', () => {
    const html = render();
    expect(html).toContain('Запомни цвета · 0:13');
    expect(html.match(/role="img"/g)).toHaveLength(10);
    expect(html).toContain(`aria-label="1: ${ru.colorNames[round.sample[0]!]}"`);
    expect(html).toContain('palette tray palette--inactive');
    expect(html.match(/class="swatch-btn"/g)).toHaveLength(12);
    expect(html).toContain('class="btn btn--primary">Готово<');
  });

  it('«Проверить» на месте «Готово» — доступна, когда стоит хотя бы один цвет (013 FR-001)', () => {
    const r = tick(round, T0 + MEMORIZE_MS);
    expect(render(r)).toContain('class="btn btn--primary" disabled="">Проверить<');
    expect(render(placeColor(r, 'red'))).toContain('class="btn btn--primary">Проверить<');
  });

  it('любое время на ответ — без отсчёта и полосы (013 US3)', () => {
    const r = tick(newRound(mulberry32(4), T0, { recallSeconds: 0 }), T0 + MEMORIZE_MS);
    const html = render(r, T0 + MEMORIZE_MS + 18_000);
    expect(html).toContain('class="topbar__subtitle">Расставь цвета<');
    expect(html).toContain('class="timer timer--hidden"');
  });

  it('обратный порядок назван и в расстановке, и в результате (013 US5)', () => {
    const r = tick(newRound(mulberry32(4), T0, { reverseColors: true }), T0 + MEMORIZE_MS);
    expect(render(r, T0 + MEMORIZE_MS + 18_000)).toContain('Расставь с конца · 0:42');
    const first = r.sample[r.sample.length - 1]!;
    const html = render(check(placeColor(r, first)), T0 + MEMORIZE_MS + 30_000);
    expect(html).toContain('Пример с конца');
    expect(html).toContain(`1: ${ru.colorNames[first]} — верно`);
  });

  it('цвета повторяются — поставленный остаётся в палитре (013 US5)', () => {
    const r = tick(newRound(mulberry32(4), T0, { repeatColors: true }), T0 + MEMORIZE_MS);
    expect(render(placeColor(r, r.sample[0]!), T0 + MEMORIZE_MS)).not.toContain('data-used="true"');
  });

  it('есть ошибки — можно повторить полоску; всё верно — кнопки нет (013 US6)', () => {
    const r = tick(round, T0 + MEMORIZE_MS);
    expect(render(check(r))).toContain('class="btn btn--ghost">Повторить эту полоску<');
    const all = round.sample.reduce(placeColor, r);
    expect(render(check(all))).not.toContain('Повторить эту полоску');
  });

  it('расстановка: пустые ячейки, первая выбрана, пример скрыт', () => {
    const r = tick(round, T0 + MEMORIZE_MS);
    const html = render(r, T0 + MEMORIZE_MS + 18_000);
    expect(html).toContain('Расставь цвета · 0:42');
    expect(html).not.toContain('role="img"');
    expect(html).toContain('aria-pressed="true" aria-label="Ячейка 1, пусто"');
    expect(html).toContain('Проверить');
    expect(html.match(/class="slot__color tray"/g)).toHaveLength(10);
  });

  it('поставленный цвет исчезает из палитры, возвращённый — снова в ней (005 FR-005, FR-006)', () => {
    const start = tick(round, T0 + MEMORIZE_MS);
    const placed = placeColor(start, 'red');
    const html = render(placed);
    const red = 'style="--swatch:var(--swatch-unique-red)"';
    expect(html).toContain('class="palette tray"');
    expect(html.match(/class="swatch-btn"/g)).toHaveLength(12);
    expect(html).toMatch(/class="swatch-btn" data-used="true" aria-disabled="true" aria-label="красный, уже в полоске"/);
    expect(html.split(red)).toHaveLength(2);
    expect(html).toContain('aria-label="Ячейка 1: красный"');

    const back = render(tapSlot(placed, 0));
    expect(back).not.toContain('data-used="true"');
    expect(back).toContain('aria-label="Ячейка 1, пусто"');
  });

  it('14 цветов: два столбца, палитра из 16, счёт «N из 14» (006 FR-002, FR-006)', () => {
    const big = newRound(mulberry32(4), T0, { colorCount: 14 });
    const html = render(big);
    expect(html.match(/role="img"/g)).toHaveLength(14);
    expect(html.match(/class="swatch-btn"/g)).toHaveLength(16);
    expect(html).toContain('class="color-body color-body--wide"');
    expect(html).toContain('style="--rows:7"');
    expect(render(round)).not.toContain('color-body--wide');
    expect(render(round)).toContain('style="--rows:10"');
    expect(render(check(tick(big, T0 + MEMORIZE_MS)))).toContain('0 из 14');
  });

  it('без лишних цветов в палитре 10 цветов примера; прежний набор — свои токены (005 FR-002, FR-004)', () => {
    const r = newRound(mulberry32(4), T0, { extraColors: false, uniqueColors: false });
    const html = render(r);
    expect(html.match(/class="swatch-btn"/g)).toHaveLength(10);
    expect(html).not.toContain('swatch-unique-');
    expect(html).toContain(`var(--swatch-${r.sample[0]})`);
  });

  it('результат: счёт, оценка, строки с отметками; шарики только при 10 из 10', () => {
    let r = tick(round, T0 + MEMORIZE_MS);
    for (const c of round.sample.slice(0, 7)) r = placeColor(r, c);
    const html = render(check(r), T0 + MEMORIZE_MS + 30_000);
    expect(html).toContain('7 из 10');
    expect(html).toContain('Отлично!');
    expect(html).toContain('Твой ответ');
    expect(html.match(/mark--ok/g)).toHaveLength(7);
    expect(html.match(/mark--bad/g)).toHaveLength(3);
    expect(html).toContain('Ещё раз');
    expect(html).not.toContain('balloons-layer');

    let all = tick(round, T0 + MEMORIZE_MS);
    for (const c of round.sample) all = placeColor(all, c);
    expect(render(check(all), T0 + MEMORIZE_MS + 30_000)).toContain('balloons-layer');
  });
});

describe('ColorsResultHead (013 US2, US4, US6)', () => {
  const note = (correct: number, total: number, outcome: RoundOutcome | null, practice = false) => {
    const html = renderToStaticMarkup(<ColorsResultHead correct={correct} total={total} practice={practice} outcome={outcome} s={ru} />);
    expect(html).toContain(`>${correct} из ${total}<`);
    return /result-head__note">([^<]*)</.exec(html)?.[1];
  };

  it('первый раз — без сравнения, лучше прежнего, не лучше', () => {
    expect(note(7, 10, { best: null, next: null })).toBe('');
    expect(note(9, 10, { best: 7, next: null })).toBe('Лучший результат! Было 7');
    expect(note(7, 10, { best: 9, next: null })).toBe('Лучший результат: 9 из 10');
  });

  it('автоматическая сложность — что дальше', () => {
    expect(note(10, 10, { best: 9, next: 12 })).toBe('Лучший результат! Было 9 · Дальше — 12 цветов');
    expect(note(2, 8, { best: null, next: 6 })).toBe('Дальше — 6 цветов');
  });

  it('повтор не засчитывается', () => {
    expect(note(9, 10, null, true)).toBe('Повтор не засчитывается');
  });
});

describe('EquationsModeScreen (007 FR-002, FR-003)', () => {
  const EMPTY: LevelSummary = { total: 0, best: null, average: null, types: [] };
  const render = (patch: Partial<Settings> = {}, s = ru, summary = EMPTY) =>
    renderToStaticMarkup(
      <EquationsModeScreen
        s={s}
        settings={{ ...SETTINGS, ...patch }}
        summary={summary}
        onSettingsChange={noop}
        onStart={noop}
        onBack={noop}
      />,
    );

  it('сложность — сегменты, выбранная отмечена', () => {
    const html = render();
    expect(html).toContain('Сложность');
    expect(html).toContain('aria-pressed="true">Средние<');
    for (const level of ['Простые', 'Сложные']) expect(html).toContain(`aria-pressed="false">${level}<`);
  });

  it('список типов: у каждого галочка и пример, отмечены выбранные', () => {
    const html = render();
    expect(html.match(/role="checkbox" aria-checked="true"/g)).toHaveLength(9);
    for (const name of Object.values(ru.equationTypeNames)) expect(html).toContain(`>${name}<`);
    expect(html).toContain('логарифм по основанию 2 от икс равно 5');
    expect(html).toContain('модуль от открыть скобку икс минус 3 закрыть скобку равно 5');
    expect(html).toContain('икс плюс игрек равно 7 , икс минус игрек равно 1');
    expect(html).toContain('>Начать<');

    const some = render({ equationTypes: ['power', 'radical'] });
    expect(some.match(/role="checkbox" aria-checked="true"/g)).toHaveLength(2);
    expect(some.match(/role="checkbox" aria-checked="false"/g)).toHaveLength(7);
    expect(some).not.toContain('disabled=""');
  });

  it('серия и время — изначально без конца и без времени (015 FR-003, FR-004)', () => {
    const html = render();
    expect(html).toContain('aria-pressed="true">Без конца<');
    expect(html).toContain('aria-pressed="false">10 задач<');
    expect(html).toMatch(/aria-checked="false" aria-labelledby="equation-timer-label"/);
    const on = render({ equationSeries: true, equationTimer: true });
    expect(on).toContain('aria-pressed="true">10 задач<');
    expect(on).toMatch(/aria-checked="true" aria-labelledby="equation-timer-label"/);
  });

  it('сколько разобрано — всего и по типам (015 US5)', () => {
    const summary: LevelSummary = {
      total: 14,
      best: 8,
      average: 24.6,
      types: [
        { type: 'linear', count: 13 },
        { type: 'system', count: 1 },
      ],
    };
    const html = render({}, ru, summary);
    expect(html).toContain('Статистика: Средние');
    const values = (markup: string) => [...markup.matchAll(/class="stats__value">([^<]*)</g)].map((m) => m[1]);
    expect(values(html)).toEqual(['14', '0:08', '0:25']);
    expect(html).toMatch(/class="stats__row"><span>Линейные<\/span><span class="stats__count">13</);
    expect(html).toMatch(/class="stats__row"><span>Системы<\/span><span class="stats__count">1</);
    expect(values(render())).toEqual(['0', '—', '—']);
    expect(render()).not.toContain('stats__row');
  });

  it('ни одного типа — «Начать» недоступна и видна подсказка', () => {
    const html = render({ equationTypes: [] });
    expect(html).toMatch(/<button[^>]* disabled=""[^>]*>Начать</);
    expect(html).toContain('Выбери хотя бы один тип');
    expect(render()).not.toContain('Выбери хотя бы один тип');
    expect(render({ equationTypes: [] }, en)).toContain('Choose at least one type');
  });
});

describe('EquationsScreen (007)', () => {
  const game: EquationGame = { ...newEquationGame(SETTINGS, mulberry32(1)), equation: EQUATION_EXAMPLES.quadratic, number: 5 };
  const render = (g = game, s = ru, timed = false) =>
    renderToStaticMarkup(
      <EquationsScreen
        s={s}
        soundOn={false}
        options={SETTINGS}
        timed={timed}
        onSolved={noop}
        onBack={noop}
        onMenu={noop}
        initialGame={g}
      />,
    );

  it('уравнение, сложность и номер; ответа нет в разметке, времени и счёта нет (FR-008, FR-009)', () => {
    const html = render();
    expect(html).toContain('Средние · № 5');
    expect(html).toContain('икс в квадрате минус 5 икс плюс 6 равно 0');
    expect(html).not.toContain('икс 1 равно 2');
    expect(html).not.toContain('timer');
    expect(html).toMatch(/class="equation-answer"[^>]*><\/div>/);
  });

  it('ответ скрыт: внизу одна кнопка — «Показать ответ» (FR-008)', () => {
    const html = render();
    expect(html.match(/class="btn/g)).toHaveLength(1);
    expect(html).toContain('class="btn btn--primary">Показать ответ<');
    expect(html).not.toContain('Следующее');
    expect(html).not.toContain('Скрыть ответ');
  });

  it('ответ показан: все корни, та же кнопка — «Следующее», «Скрыть ответ» — бейдж на карточке', () => {
    const html = render(toggleAnswer(game));
    expect(html).toContain('икс 1 равно 2');
    expect(html).toContain('икс 2 равно 3');
    expect(html.match(/class="btn/g)).toHaveLength(1);
    expect(html).toContain('class="btn btn--primary">Следующее<');
    expect(html).not.toContain('Показать ответ');
    expect(html).toContain('class="badge badge--action equation-card__hide">Скрыть ответ<');
    expect(html.indexOf('Скрыть ответ')).toBeLessThan(html.indexOf('color-actions'));
    expect(render(toggleAnswer(game), en)).toContain('Hide answer');
  });

  it('«Предыдущая задача» — бейдж слева, только когда есть куда вернуться (008 FR-002)', () => {
    const badge = 'class="badge badge--action equation-card__previous">Предыдущая задача<';
    expect(render(toggleAnswer(game))).not.toContain('Предыдущая задача');

    const second = nextEquation(toggleAnswer(game), SETTINGS, mulberry32(2));
    expect(render(second)).toContain(badge);
    expect(render(second)).not.toContain('Скрыть ответ');
    expect(render(toggleAnswer(second))).toContain(badge);
    expect(render(toggleAnswer(second))).toContain('Скрыть ответ');
    expect(render(second, en)).toContain('>Previous problem<');

    const back = render(previousEquation(second));
    expect(back).toContain('Средние · № 5');
    expect(back).toContain('икс 2 равно 3');
    expect(back).not.toContain('Предыдущая задача');
  });

  it('VoiceOver объявляет уравнение и ответ, но не появление «Скрыть ответ»', () => {
    const html = render(toggleAnswer(game));
    expect(html.match(/aria-live="polite"/g)).toHaveLength(2);
    expect(html).toMatch(/class="panel equation-card">/);
    expect(html).toMatch(/class="equation"[^>]* aria-live="polite"/);
    expect(html).toMatch(/class="equation-answer" aria-live="polite"/);
  });

  it('длина уравнения задаёт размер текста', () => {
    const equation: Equation = { ...EQUATION_EXAMPLES.power, left: X, right: num(1234) };
    expect(render({ ...game, equation })).toContain('style="--len:8"');
  });

  it('время — в шапке, только если включено (015 US4)', () => {
    const thinking = { ...game, elapsedMs: 12_900 };
    expect(render(thinking)).toContain('>Средние · № 5<');
    expect(render(thinking, ru, true)).toContain('>Средние · № 5 · 0:12<');
  });

  it('система — два уравнения со скобкой, ответ — x и y (015 US2)', () => {
    const html = render(toggleAnswer({ ...game, equation: EQUATION_EXAMPLES.system }));
    expect(html).toContain('class="equation equation--system"');
    expect(html).toContain('equation__brace');
    expect(html).toContain('>Система:<');
    expect(html).toContain('икс плюс игрек равно 7');
    expect(html).toContain('икс минус игрек равно 1');
    expect(html).toContain('икс равно 4');
    expect(html).toContain('игрек равно 3');
    expect(render()).not.toContain('equation__brace');
  });

  it('«Разбор» — только когда ответ показан (015 US1)', () => {
    expect(render()).not.toContain('Разбор');
    const html = render(toggleAnswer(game));
    expect(html).toContain('class="badge badge--action equation-card__explain" aria-expanded="false">Разбор<');
    expect(html).not.toContain('equation-steps');
  });

  it('серия: номер из скольких, после последней — «Итог» (015 US3)', () => {
    const series = { ...game, total: 10 };
    expect(render(series)).toContain('>Средние · 5 из 10<');
    expect(render(toggleAnswer(series))).toContain('>Следующее<');
    expect(render(toggleAnswer({ ...series, number: 10 }))).toContain('>Итог<');
  });
});

describe('EquationSteps — разбор (015 US1)', () => {
  const steps = (equation: Equation, s = ru) => renderToStaticMarkup(<EquationSteps steps={equation.steps} s={s} />);

  it('пояснение и уравнение после действия; две ветви — рядом', () => {
    const html = steps({
      ...EQUATION_EXAMPLES.linear,
      steps: [
        { note: 'moveNumber', numbers: [], equations: [[times(3, X), num(15)]] },
        { note: 'vieta', numbers: [5, -6], equations: [[X, num(-1)], [X, num(6)]] },
      ],
    });
    expect(html.match(/<li/g)).toHaveLength(2);
    expect(html).toContain('Переносим число вправо');
    expect(html).toContain('3 икс равно 15');
    expect(html).toContain('Теорема Виета: сумма корней 5, произведение −6');
    expect(html).toContain('икс равно минус 1');
  });

  it('у каждого действия каждого типа есть пояснение на обоих языках', () => {
    const rng = mulberry32(9);
    for (const type of EQUATION_TYPES)
      for (const level of EQUATION_LEVELS)
        for (let i = 0; i < 25; i++) {
          const equation = generateEquation(type, level, rng);
          for (const s of [ru, en]) expect(steps(equation, s), type).not.toMatch(/undefined|NaN|equation-steps__note"><\/p>/);
        }
  });
});

describe('SeriesSummary — итог серии (015 US3)', () => {
  const rng = mulberry32(4);
  let series = newEquationGame({ ...SETTINGS, equationSeries: true }, rng);
  while (!isLast(series)) series = nextEquation(toggleAnswer({ ...series, elapsedMs: 6000 }), SETTINGS, rng);
  series = toggleAnswer({ ...series, elapsedMs: 16_000 });
  const render = (timed: boolean) =>
    renderToStaticMarkup(<SeriesSummary views={seriesViews(series)} timed={timed} s={ru} onAgain={noop} onMenu={noop} />);

  it('все задачи с ответами; «В меню» и «Ещё 10»', () => {
    const html = render(false);
    expect(html.match(/<li/g)).toHaveLength(10);
    expect(html.match(/class="series__answer"/g)).toHaveLength(10);
    expect(html).toContain('class="series__total">10 задач<');
    expect(html).toContain('>В меню<');
    expect(html).toContain('>Ещё 10<');
    expect(html).not.toContain('series__time');
  });

  it('на время — сколько всего, в среднем и на каждую', () => {
    const html = render(true);
    expect(html).toContain('10 задач · 1:10 · в среднем 0:07');
    expect(html.match(/class="series__time">0:06</g)).toHaveLength(9);
    expect(html).toContain('class="series__time">0:16<');
  });
});

describe('MathView — запись формул (007 FR-010)', () => {
  const render = (...args: Parameters<typeof tokens>) =>
    renderToStaticMarkup(<MathView tokens={tokens(...args)} s={ru} />).replace(/<svg.*?<\/svg>/g, '<svg/>');

  it('степень, дробный показатель, логарифм', () => {
    expect(render(pow(X, ratio(num(3), num(2))))).toContain('x<sup class="math__sup">3/2</sup>');
    expect(render(times(3, log(num(2), X)))).toContain('3 log<sub class="math__sub">2</sub> x');
  });

  it('корень — знак и черта над всем выражением, у кубического — показатель', () => {
    expect(render(root(2, plus(X, 7)))).toContain('<span class="math__root"><svg/><span class="math__radicand">x + 7</span></span>');
    expect(render(root(3, X))).toContain('<span class="math__root"><span class="math__degree">3</span><svg/>');
  });

  it('на экране — запись, для VoiceOver — слова', () => {
    const html = render(pow(X, num(2)));
    expect(html).toContain('<span class="math" aria-hidden="true">');
    expect(html).toContain('<span class="sr-only">икс в квадрате</span>');
  });
});

describe('Celebration', () => {
  const render = (balloons: boolean) =>
    renderToStaticMarkup(
      <Celebration
        title="Уровень 1 пройден!"
        lines={['Ходов: 11', 'Дальше: 20 карточек']}
        actionLabel="Следующий уровень"
        balloons={balloons}
        s={ru}
        onAction={noop}
        onMenu={noop}
      />,
    );

  it('заголовок, строки текста и кнопки (FR-009)', () => {
    const html = render(true);
    for (const text of ['Уровень 1 пройден!', 'Ходов: 11<br/>Дальше: 20 карточек', 'Следующий уровень', 'В меню'])
      expect(html).toContain(text);
    expect(html.match(/class="balloon"/g)?.length).toBeGreaterThanOrEqual(10);
  });

  it('шарики — только когда их задаёт игра (009)', () => {
    expect(render(false)).not.toContain('balloon');
  });
});

describe('Судоку (009)', () => {
  const givens = parseDigits('530070000600195000098000060800060003400803001700020006060000280000419005000080079')!;
  const solution = parseDigits('534678912672195348198342567859761423426853791713924856961537284287419635345286179')!;
  const start = (level: SudokuLevel = 'hard') => addTime(newSudokuGame({ level, givens, solution }), 754_900);
  const solved = (level: SudokuLevel = 'hard') => ({ ...start(level), values: solution });

  describe('экран режима', () => {
    const render = (patch: Partial<Parameters<typeof SudokuModeScreen>[0]> = {}) =>
      renderToStaticMarkup(
        <SudokuModeScreen
          s={ru}
          settings={SETTINGS}
          stats={addResult(addResult(emptyStats(), 'hard', 605), 'hard', 895)}
          games={{}}
          onSettingsChange={noop}
          onStart={noop}
          onResume={noop}
          onBack={noop}
          {...patch}
        />,
      );

    it('шесть уровней с пояснениями, выбран один; одна кнопка — «Новая игра» (009 FR-002, 010 FR-001)', () => {
      const html = render();
      expect(html).toContain('role="radiogroup"');
      expect(html.match(/role="radio"/g)).toHaveLength(6);
      expect(html.indexOf('>Экстрим<')).toBeLessThan(html.indexOf('>Безумие<'));
      expect(html.indexOf('>Безумие<')).toBeLessThan(html.indexOf('>Невозможное<'));
      expect(html.match(/role="radio" aria-checked="true"/g)).toHaveLength(1);
      for (const text of [...Object.values(ru.sudokuLevels), ...Object.values(ru.sudokuLevelTexts)]) expect(html).toContain(text);
      expect(html).toMatch(/aria-checked="true"(?:(?!role="radio").)*Сложный/);
      expect(html).toContain('class="mode-hero__icon"');
      expect(html).not.toContain('mode-hero__text');
      expect(html.match(/class="btn/g)).toHaveLength(1);
      expect(html).toContain('class="btn btn--primary">Новая игра<');
      expect(html).not.toContain('Продолжить');
    });

    it('у каждого уровня — сколько сыграно, над столбцом — всего; с подсказками тоже (010 FR-009)', () => {
      const stats = addPlayed(addPlayed(addResult(addResult(emptyStats(), 'easy', 60), 'insane', 5000), 'insane'), 'hard');
      const html = render({ stats });
      const counts = [...html.matchAll(/class="check-row__count"[^>]*>(\d+)</g)].map((m) => m[1]);
      expect(counts).toEqual(['1', '0', '1', '0', '2', '0']);
      expect(html).toContain('class="option-head__count">Всего сыграно: 4<');
      expect(html).toContain('<span class="sr-only">Сыграно: 2</span>');
      expect(html).toContain('class="stats__value">0</span><span class="stats__label">Решено без подсказок<');
    });

    it('вопросы говорят «не засчитается как решённая» — в сыгранные игра попадёт (010 FR-010)', () => {
      for (const text of [ru.hintConfirm, ru.checkConfirm, ru.answerConfirm, ru.hintsNotCounted]) {
        expect(text).toMatch(/не засчит\S+ как решённая/);
        expect(text).not.toContain('статистик');
      }
      for (const text of [en.hintConfirm, en.checkConfirm, en.answerConfirm, en.hintsNotCounted])
        expect(text).toMatch(/not count as solved/);
    });

    it('«Подсказки» изначально включены, «Проверка на ошибки» — нет (014 FR-007)', () => {
      const html = render();
      expect(html).toMatch(/role="switch"[^>]* aria-checked="true" aria-labelledby="sudoku-hints-label"/);
      expect(html).toMatch(/role="switch"[^>]* aria-checked="false" aria-labelledby="sudoku-check-label"/);
      const changed = render({ settings: { ...SETTINGS, sudokuHints: false, sudokuCheck: true } });
      expect(changed).toMatch(/aria-checked="false" aria-labelledby="sudoku-hints-label"/);
      expect(changed).toMatch(/aria-checked="true" aria-labelledby="sudoku-check-label"/);
    });

    it('у уровней с незаконченной игрой — «Начата» и время (014 US9)', () => {
      const html = render({ games: { easy: start('easy'), insane: start('insane') } });
      expect(html.match(/class="check-row__note">Начата · 12:34</g)).toHaveLength(2);
      expect(html).toMatch(/>Безумие<(?:(?!role="radio").)*Начата · 12:34/);
      expect(html).not.toMatch(/>Сложный<(?:(?!role="radio").)*Начата/);
    });

    it('статистика выбранного уровня (FR-011)', () => {
      const html = render();
      expect(html).toContain('Статистика: Сложный');
      const values = (markup: string) => [...markup.matchAll(/class="stats__value">([^<]*)</g)].map((m) => m[1]);
      expect(values(html)).toEqual(['2', '10:05', '12:30']);
      expect(values(render({ settings: { ...SETTINGS, sudokuLevel: 'easy' } }))).toEqual(['0', '—', '—']);
    });

    it('незаконченная игра — внизу «Продолжить» со временем и под ней «Новая игра» (FR-013)', () => {
      const html = render({ games: { hard: start() } });
      const actions = html.slice(html.indexOf('class="mode-actions"'));
      expect(html.match(/class="btn/g)).toHaveLength(2);
      expect(actions).toMatch(/class="btn btn--primary">Продолжить · 12:34<\/button><button type="button" class="btn">Новая игра</);
    });
  });

  it('подбор: уровень, что происходит, «Назад» (010 FR-005)', () => {
    const html = renderToStaticMarkup(
      <SudokuSearchScreen s={ru} level="insane" search={searchSudoku('insane', mulberry32(1))} onFound={noop} onBack={noop} />,
    );
    expect(html).toContain('class="topbar__subtitle">Безумие<');
    expect(html).toMatch(/role="status"(?:(?!<\/div>).)*Подбираем судоку…/);
    expect(html).toContain('aria-label="Назад"');
  });

  describe('игра', () => {
    const render = (game = start(), best: number | null = null, options = { hints: true, check: false }) =>
      renderToStaticMarkup(
        <SudokuScreen
          s={ru}
          soundOn={false}
          initialGame={game}
          best={best}
          hintsOn={options.hints}
          checkOn={options.check}
          onSave={noop}
          onFinish={noop}
          onNewGame={noop}
          onBack={noop}
          onMenu={noop}
        />,
      );
    const cells = (html: string) => html.match(/class="sudoku__cell"/g) ?? [];

    it('вверху время, уровень и рекорд (FR-005)', () => {
      expect(render()).toContain('class="topbar__title">12:34<');
      expect(render()).toContain('class="topbar__subtitle">Сложный<');
      expect(render(start(), 605)).toContain('Сложный · лучшее 10:05');
    });

    it('81 клетка с подписями: условие, пусто, своя цифра, пометки, ошибка (FR-015)', () => {
      let game = enterDigit(start(), 2, 4);
      game = toggleNote(toggleNote(game, 3, 6), 3, 2);
      game = enterDigit(game, 40, 8);
      const html = render(game);
      expect(cells(html)).toHaveLength(81);
      for (const label of [
        'Строка 1, столбец 1: 5, условие',
        'Строка 1, столбец 3: 4',
        'Строка 1, столбец 4: пометки 2, 6',
        'Строка 1, столбец 6: пусто',
        'Строка 5, столбец 5: 8, ошибка',
      ])
        expect(html).toContain(`aria-label="${label}"`);
      expect(html).toContain('data-kind="given"');
      expect(html).toContain('data-kind="player"');
      expect(html.match(/data-error="true"/g)!.length).toBeGreaterThanOrEqual(2);
    });

    it('клавиши с остатком цифр, действия; «Заполнить» — начиная со «Сложного»', () => {
      const html = render();
      expect(html.match(/class="key"/g)).toHaveLength(10);
      expect(html).toContain('aria-label="7, осталось 6"');
      for (const label of ['Отменить', 'Пометки', 'Заполнить', 'Подсказка', 'Ответ']) expect(html).toContain(`>${label}<`);
      expect(html).toContain('aria-label="Показать ответ"');
      for (const level of ['extreme', 'insane', 'impossible'] as const) expect(render(start(level))).toContain('>Заполнить<');
      expect(render(start('easy'))).not.toContain('>Заполнить<');
      expect(render(start('medium'))).not.toContain('>Заполнить<');
    });

    /** Подписи действий по рядам. */
    const tools = (html: string) =>
      html
        .split('class="tools"')
        .slice(1)
        .map((row) => [...row.matchAll(/<span>([^<]*)<\/span><\/button>/g)].map((m) => m[1]));

    it('действия: первые уровни — один ряд, со «Сложного» — два (014 FR-008)', () => {
      const edit = ['Отменить', 'Вернуть', 'Пометки', 'Заполнить', 'Метки'];
      expect(tools(render())).toEqual([edit, ['Развилка', 'Вернуться', 'Подсказка', 'Ответ']]);
      expect(tools(render(start('medium')))).toEqual([['Отменить', 'Вернуть', 'Пометки', 'Подсказка', 'Ответ']]);
      const both = { hints: true, check: true };
      expect(tools(render(start(), null, both))[1]).toEqual(['Развилка', 'Вернуться', 'Проверить', 'Подсказка', 'Ответ']);
      expect(tools(render(start('medium'), null, both))).toEqual([
        ['Отменить', 'Вернуть', 'Пометки'],
        ['Проверить', 'Подсказка', 'Ответ'],
      ]);
      expect(tools(render(start('easy'), null, both))).toEqual([['Отменить', 'Вернуть', 'Пометки', 'Подсказка', 'Ответ']]);
      expect(tools(render(start('easy'), null, { hints: false, check: false }))).toEqual([['Отменить', 'Вернуть', 'Пометки', 'Ответ']]);
    });

    it('заполнять нечего — на месте «Заполнить» «Убрать» (009 FR-007, 014 FR-005)', () => {
      expect(tools(render(toggleNote(start(), 3, 6)))[0]).toContain('Заполнить');
      const full = render(fillNotes(start()));
      expect(tools(full)[0]).toEqual(['Отменить', 'Вернуть', 'Пометки', 'Убрать', 'Метки']);
      expect(full).toContain('aria-label="Убрать все пометки"');
    });

    it('недоступны: отмена без ходов, возврат без отмены, «Вернуться» без развилки', () => {
      const off = (html: string) =>
        [...html.matchAll(/class="tool" disabled=""[^>]*>(?:(?!<\/button>).)*<span>([^<]*)<\/span>/g)].map((m) => m[1]);
      expect(off(render())).toEqual(['Отменить', 'Вернуть', 'Вернуться']);
      const tried = enterDigit(fork(start()), 2, 4);
      expect(off(render(tried))).toEqual(['Вернуть']);
      expect(off(render(undo(undo(tried))))).toEqual(['Отменить', 'Вернуться']);
      expect(render()).toContain('aria-label="Вернуться к развилке"');
    });

    it('цифры после развилок отличаются и названы (014 US1)', () => {
      const html = render(enterDigit(fork(enterDigit(fork(enterDigit(start(), 2, 4)), 3, 6)), 5, 8));
      expect(html).toContain('aria-label="Строка 1, столбец 3: 4"');
      expect(html).toContain('data-fork="1" aria-pressed="false" aria-label="Строка 1, столбец 4: 6, после развилки 1"');
      expect(html).toContain('data-fork="2" aria-pressed="false" aria-label="Строка 1, столбец 6: 8, после развилки 2"');
    });

    it('метка — рамка и в подписи (014 US5)', () => {
      const html = render(setColor(start(), 0, 3));
      expect(html).toContain('data-color="3"');
      expect(html).toContain('Строка 1, столбец 1: 5, условие, метка: синяя');
    });

    it('пауза — в шапке; в законченной игре её нет (014 US7)', () => {
      expect(render()).toContain('class="icon-btn" aria-label="Пауза"');
      expect(render(revealAnswer(start()))).not.toContain('Пауза');
    });

    it('после проверки вместо рекорда — пометка (014 US6)', () => {
      expect(render(withHelp(start(), 'check'), 605)).toContain('Сложный · с проверкой');
    });

    it('после подсказки вместо рекорда — пометка, клетка подсказки отличается (US4)', () => {
      const html = render(openHint(start(), 2), 605);
      expect(html).toContain('Сложный · с подсказками');
      expect(html).not.toContain('лучшее');
      expect(html).toContain('aria-label="Строка 1, столбец 3: 4, подсказка"');
      expect(html).toContain('data-kind="help"');
    });

    it('показан ответ: решение на поле, «В меню» и «Новая игра» вместо клавиш (FR-010)', () => {
      const html = render(revealAnswer(enterDigit(enterDigit(start(), 2, 4), 3, 1)));
      expect(html).toContain('Сложный · показан ответ');
      expect(html).toContain('aria-label="Строка 1, столбец 3: 4"');
      expect(html).toContain('aria-label="Строка 1, столбец 4: 6, подсказка"');
      expect(html).not.toContain('пусто');
      expect(html).not.toContain('class="key"');
      expect(html).not.toContain('Подсказка<');
      expect(html).toContain('class="btn btn--primary">Новая игра<');
      expect(html).toContain('class="btn">В меню<');
    });
  });

  describe('поле: выделение цифры и шаг подсказки (014 FR-002, FR-004)', () => {
    const board = (game: SudokuGame, patch: Partial<Parameters<typeof SudokuBoard>[0]> = {}) =>
      renderToStaticMarkup(
        <SudokuBoard game={game} selected={null} digit={null} wrong={null} hint={null} s={ru} onSelect={noop} {...patch} />,
      );
    /** Разметка одной клетки. */
    const cell = (html: string, index: number) => html.split('class="sudoku__cell"')[index + 1]!;

    it('цифра выбранной клетки выделена и в пометках', () => {
      const game = toggleNote(toggleNote(start(), 3, 5), 3, 6);
      const html = board(game, { selected: 0 });
      expect(cell(html, 14)).toContain('data-mark="same"');
      expect(cell(html, 3)).toMatch(/data-note="key"[^>]*>5</);
      expect(cell(html, 3)).not.toMatch(/data-note="key"[^>]*>6</);
    });

    it('клетка не выбрана — выделена выбранная цифра', () => {
      const html = board(toggleNote(start(), 3, 5), { digit: 5 });
      expect(html.match(/data-mark="same"/g)).toHaveLength(3);
      expect(html).toContain('data-note="key"');
      expect(html).not.toContain('data-mark="peer"');
    });

    it('проверка отмечает неверные цифры (014 US6)', () => {
      const game = enterDigit(start(), 2, 1);
      expect(cell(board(game), 2)).not.toContain('data-error');
      const html = board(game, { wrong: wrongCells(game) });
      expect(cell(html, 2)).toContain('data-error="true"');
      expect(html).toContain('Строка 1, столбец 3: 1, ошибка');
    });

    it('шаг подсказки: группа, клетки приёма, вычеркнутые варианты', () => {
      const hint: HintStep = {
        technique: 'nakedPair',
        digits: [1, 2],
        cells: [2, 3],
        ends: null,
        area: [0, 1, 2, 3, 4, 5, 6, 7, 8],
        unit: 'row',
        across: null,
        options: CELLS.map((c) => (c === 2 || c === 3 ? 0b11 : c === 5 ? 0b111 : 0)),
        removed: [[5, 0b11]],
        place: false,
      };
      const html = board(toggleNote(start(), 12, 4), { hint });
      expect(cell(html, 2)).toContain('data-mark="same"');
      expect(cell(html, 0)).toContain('data-mark="peer"');
      expect(cell(html, 2).match(/data-note="key"/g)).toHaveLength(2);
      expect(cell(html, 5).match(/data-note="gone"/g)).toHaveLength(2);
      expect(cell(html, 5)).toMatch(/<span style="[^"]*">3</);
      expect(cell(html, 12)).not.toContain('sudoku__notes');
      expect(cell(board(start(), { hint: { ...hint, cells: [2], removed: [], place: true } }), 2)).toContain('data-mark="selected"');
    });
  });

  describe('клавиши (014 FR-004, FR-006)', () => {
    const keypad = (patch: Partial<Parameters<typeof SudokuKeypad>[0]> = {}) =>
      renderToStaticMarkup(
        <SudokuKeypad
          game={{ ...start(), values: solution.map((d, c) => (c === 2 ? 0 : d)) }}
          mode="digit"
          selected
          digit={null}
          s={ru}
          onDigit={noop}
          onColor={noop}
          onErase={noop}
          onClearColors={noop}
          {...patch}
        />,
      );

    it('цифра, стоящая 9 раз, недоступна; без выбранной клетки ею выделяют', () => {
      expect(keypad().match(/class="key"[^>]*disabled=""/g)).toHaveLength(8);
      expect(keypad()).toMatch(/aria-label="4, осталось 1"/);
      expect(keypad({ selected: false })).not.toContain('disabled=""');
      expect(keypad({ selected: false, digit: 7 })).toMatch(/aria-pressed="true" aria-label="7, осталось 0"/);
    });

    it('пометки — другой фон; метки — четыре цвета, «стереть» и «Убрать все метки»', () => {
      expect(keypad({ mode: 'note' })).toContain('class="keypad keypad--notes"');
      const marks = keypad({ mode: 'color' });
      for (const name of ['оранжевая', 'зелёная', 'синяя', 'розовая']) expect(marks).toContain(`aria-label="Метка: ${name}"`);
      expect(marks).toContain('aria-label="Стереть"');
      expect(marks).toMatch(/class="key key--wide" disabled=""[^>]*>Убрать все метки</);
      expect(keypad({ mode: 'color', game: setColor(start(), 0, 3) })).not.toMatch(/key--wide" disabled/);
    });
  });

  describe('панель подсказки (014 US2)', () => {
    const panel = (hint: Hint, step = 0) =>
      renderToStaticMarkup(<SudokuHint hint={hint} step={step} s={ru} onStep={noop} onPlace={noop} onClose={noop} />);
    /** Первая за игру подсказка в несколько шагов. */
    const longHint = (): Hint => {
      let game = newSudokuGame(runSearch(searchSudoku('extreme', mulberry32(1)), () => true)!);
      for (;;) {
        const hint = findHint(game, null);
        if (hint.steps.length > 2) return hint;
        game = openHint(game, hint.cell);
      }
    };

    it('один шаг: приём, объяснение, «Поставить»', () => {
      const html = panel(findHint({ ...start(), values: solution.map((d, c) => (c === 57 ? 0 : d)) }, null));
      expect(html).toContain('class="hint__title" id="hint-title">Единственное место<');
      expect(html).toContain('В этом квадрате цифра 5 может стоять только здесь');
      expect(html).toContain('class="btn btn--primary">Поставить 5<');
      expect(html).toContain('aria-label="Закрыть"');
      expect(html).not.toContain('>Дальше<');
      expect(html).not.toContain('hint__count');
    });

    it('несколько шагов: «Дальше», «Назад», в конце — «Поставить»', () => {
      const hint = longHint();
      const total = hint.steps.length;
      expect(panel(hint)).toContain(`class="hint__count">1 из ${total}<`);
      expect(panel(hint)).toContain('>Дальше<');
      expect(panel(hint)).not.toContain('>Назад<');
      expect(panel(hint, 1)).toContain('>Назад<');
      expect(panel(hint, total - 1)).toContain(`>Поставить ${hint.digit}<`);
    });

    it('ошибка на поле и клетка без объяснения', () => {
      const mistake = panel(findHint(enterDigit(start(), 2, 1), null));
      expect(mistake).toContain('неверная цифра');
      expect(mistake).toContain('>Поставить 4<');
      expect(panel({ kind: 'plain', cell: 2, digit: 4, steps: [] })).toContain('сначала нужны другие цифры');
    });

    it('у каждого приёма есть название и объяснение с цифрами', () => {
      for (const s of [ru, en]) {
        for (const { id } of TECHNIQUES) {
          const step: HintStep = {
            technique: id,
            digits: [4, 7],
            cells: [2],
            ends:
              id === 'chain' || id === 'turbot'
                ? [
                    [2, 4],
                    [10, 7],
                  ]
                : null,
            area: [],
            unit: 'row',
            across: 'col',
            options: CELLS.map(() => 0),
            removed: [],
            place: false,
          };
          const html = renderToStaticMarkup(
            <SudokuHint hint={{ kind: 'steps', cell: 2, digit: 4, steps: [step] }} step={0} s={s} onStep={noop} onPlace={noop} onClose={noop} />,
          );
          expect(html, id).toContain(s.techniqueNames[id]);
          expect(html, id).toMatch(/hint__text">[^<]*4/);
          if (step.ends && s === ru) expect(html).toContain('4 (строка 1, столбец 3) или 7 (строка 2, столбец 2)');
          expect(html, id).not.toMatch(/undefined|null|\[object/);
        }
      }
    });
  });

  describe('окно после решения (FR-011, FR-012)', () => {
    const render = (game: SudokuGame, best: number | null) =>
      renderToStaticMarkup(<SudokuResult game={game} best={best} s={ru} onNewGame={noop} onMenu={noop} />);

    it('побит рекорд — шарики, «Лучшее время!», прежнее время и разница', () => {
      const html = render(solved(), 909);
      for (const text of ['Лучшее время!', 'Сложный · 12:34', 'Было 15:09, быстрее на 2:35', 'Новая игра', 'В меню'])
        expect(html).toContain(text);
      expect(html).toContain('class="balloon"');
    });

    it('первое решение уровня — шарики, но не «Лучшее время!»', () => {
      const html = render(solved(), null);
      expect(html).toContain('Судоку решено!');
      expect(html).toContain('Первый результат на этом уровне');
      expect(html).toContain('class="balloon"');
      expect(html).not.toContain('Лучшее время');
    });

    it('рекорд не побит — без шариков, с лучшим временем', () => {
      for (const best of [600, 754]) {
        const html = render(solved(), best);
        expect(html).toContain('Судоку решено!');
        expect(html).toContain('Лучшее время: 1');
        expect(html).not.toContain('balloon');
      }
    });

    it('с подсказками — без рекорда и шариков, с объяснением', () => {
      const html = render({ ...solved(), help: 'hint' }, 909);
      expect(html).toContain('Судоку решено!');
      expect(html).toContain('С подсказками и проверкой игра не засчитывается как решённая');
      expect(html).not.toContain('balloon');
    });
  });
});
