import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { defaultSettings } from '../../domain/settings';
import { type GeometryGame, geometrySource } from '../../domain/geometry/geometryGame';
import { PLANE_TOPICS, type Problem, SOLID_TOPICS, type Topic, generateProblem } from '../../domain/geometry/problem';
import { mulberry32 } from '../../domain/rng';
import type { Settings } from '../../domain/settings';
import type { LevelSummary } from '../../domain/solvedStats';
import { isLast, newTaskGame, nextTask, seriesViews, toggleAnswer } from '../../domain/taskGame';
import { en, ru } from '../../i18n/strings';
import { GeometryFigure, ProblemFigure } from '../components/GeometryFigure';
import { ProblemRow } from '../components/ProblemText';
import { SeriesSummary } from '../components/SeriesSummary';
import { GeometryModeScreen } from './GeometryModeScreen';
import { GeometryScreen } from './GeometryScreen';
import { HomeScreen } from './HomeScreen';

const noop = () => undefined;
const SETTINGS: Settings = { ...defaultSettings('ru'), geometryLevel: 'medium' };

/** Прямоугольный треугольник: AC = 3, BC = 4, найти AB. */
const problem: Problem = generateProblem('triangles', 'easy', mulberry32(1));
const hypotenuse = (() => {
  const rng = mulberry32(1);
  for (;;) {
    const p = generateProblem('triangles', 'easy', rng);
    if (p.kind === 'hypotenuse') return p;
  }
})();

describe('главный экран (018 FR-001)', () => {
  const home = (patch: Partial<Settings> = {}, s = ru) =>
    renderToStaticMarkup(
      <HomeScreen
        s={s}
        settings={{ ...SETTINGS, ...patch }}
        progress={{ pairs: { level: 1, current: 1 }, triples: { level: 1, current: 1 } }}
        sudokuBest={null}
        unfinished={null}
        onResume={noop}
        onOpenSettings={noop}
        onOpenSudoku={noop}
        onOpenCards={noop}
        onOpenColors={noop}
        onOpenEquations={noop}
        onOpenGeometry={noop}
      />,
    );

  it('«Геометрия» — под «Уравнениями», со сложностью', () => {
    const html = home();
    expect(html.indexOf('>Геометрия<')).toBeGreaterThan(html.indexOf('>Уравнения<'));
    expect(html).toContain('>Задачи с чертежом и разбором<');
    expect(html).toMatch(/Геометрия<\/span><span class="mode-tile__text">[^<]*<\/span><span class="badge">Средние · без времени</);
    expect(home({ geometryTimer: true, geometryLevel: 'hard' }, en)).toContain('Hard · timed');
  });
});

describe('GeometryScreen (018 US1, US2)', () => {
  const game: GeometryGame = { ...newTaskGame(geometrySource(SETTINGS), mulberry32(2)), task: hypotenuse, number: 4 };
  const render = (g = game, s = ru, timed = false) =>
    renderToStaticMarkup(
      <GeometryScreen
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

  it('условие, чертёж с «?», ответа нет; внизу — «Показать ответ» (US1)', () => {
    const html = render();
    expect(html).toContain('Средние · № 4');
    expect(html).toMatch(/В треугольнике ABC угол C прямой\./);
    expect(html).toContain('Найди AB.');
    expect(html).toMatch(/<svg class="figure"[^>]*role="img" aria-label="Чертёж"/);
    expect(html).toContain('>?</text>');
    expect(html).toMatch(/class="equation-answer problem__answer"[^>]*><\/div>/);
    expect(html).toContain('class="btn btn--primary">Показать ответ<');
  });

  it('ответ: значение на месте «?», строка ответа, кнопка «Следующая», «Разбор» (US1, US2)', () => {
    const html = render(toggleAnswer(game));
    expect(html).not.toContain('>?</text>');
    expect(html).toContain(`class="figure__label figure__label--answer"`);
    expect(html).toContain('A B равно');
    expect(html).toContain('class="btn btn--primary">Следующая<');
    expect(html).toContain('>Разбор<');
    expect(html).not.toContain('problem-steps');
  });

  it('VoiceOver: условие словами', () => {
    expect(render()).toMatch(/class="sr-only">В треугольнике A B C угол C прямой\. A C равно \d+, B C равно \d+\. Найди A B\.</);
  });

  it('серия: номер из 10, после последней — «Итог» (US4)', () => {
    const series = { ...game, total: 10 };
    expect(render(series)).toContain('>Средние · 4 из 10<');
    expect(render(toggleAnswer({ ...series, number: 10 }))).toContain('>Итог<');
  });

  it('время — в шапке, если включено (US4)', () => {
    expect(render({ ...game, elapsedMs: 65_000 }, ru, true)).toContain('>Средние · № 4 · 1:05<');
  });
});

describe('GeometryFigure — чертёж (018 FR-006)', () => {
  const figure = (p: Problem, revealed = false, explained = false) =>
    renderToStaticMarkup(<GeometryFigure layout={p.layout} revealed={revealed} explained={explained} label="Чертёж" />);

  it('линии, знаки, подписи точек и данных', () => {
    const html = figure(hypotenuse);
    expect(html).toContain('class="figure__line"');
    expect(html).toContain('class="figure__mark"');
    for (const name of ['A', 'B', 'C']) expect(html).toContain(`>${name}</text>`);
  });

  it('построения разбора — только вместе с разбором', () => {
    const rng = mulberry32(4);
    let withExtra = generateProblem('area', 'hard', rng);
    while (!withExtra.figure.extra) withExtra = generateProblem('area', 'hard', rng);
    expect(figure(withExtra)).toMatch(/<svg class="figure"/);
    expect(figure(withExtra, true, true)).toMatch(/<svg class="figure figure--revealed figure--explained"/);
    expect(figure(withExtra)).toContain('class="figure__extra"');
  });

  it('ответ-чертёж «Черчения» — в рамке, виден после «Ответа» (020)', () => {
    const rng = mulberry32(5);
    let drawn = generateProblem('cubes', 'easy', rng);
    while (drawn.kind !== 'frontView') drawn = generateProblem('cubes', 'easy', rng);
    expect(figure(drawn)).toContain('class="figure__slot"');
    expect(figure(drawn)).toContain('class="figure__answer"');
    expect(figure(drawn)).toMatch(/<svg class="figure"/);
    expect(figure(drawn, true)).toMatch(/<svg class="figure figure--revealed"/);
  });

  it('объёмный: невидимое — пунктиром, можно повернуть, подсказка о повороте (019 US2)', () => {
    const cube = generateProblem('polyhedra', 'medium', mulberry32(2));
    const html = renderToStaticMarkup(<ProblemFigure problem={cube} revealed={false} explained={false} s={ru} />);
    expect(html).toContain('class="figure figure--turn"');
    expect(html).toContain('aria-label="Чертёж, можно повернуть"');
    expect(html).toContain('class="figure__dashed"');
    expect(html).toContain('>Поверни пальцем<');
    const flat = renderToStaticMarkup(<ProblemFigure problem={hypotenuse} revealed={false} explained={false} s={ru} />);
    expect(flat).not.toContain('figure--turn');
    expect(flat).not.toContain('Поверни пальцем');
  });
});

describe('GeometryModeScreen (018 US3)', () => {
  const EMPTY: LevelSummary<Topic> = { total: 0, best: null, average: null, types: [] };
  const render = (patch: Partial<Settings> = {}, s = ru, summary = EMPTY) =>
    renderToStaticMarkup(
      <GeometryModeScreen
        s={s}
        settings={{ ...SETTINGS, ...patch }}
        summary={summary}
        onSettingsChange={noop}
        onStart={noop}
        onBack={noop}
      />,
    );

  it('сложность, темы с подсказками, серия, время; изначально отмечены все темы', () => {
    const html = render();
    expect(html).toContain('aria-pressed="true">Средние<');
    expect(html.match(/role="checkbox" aria-checked="true"/g)).toHaveLength(PLANE_TOPICS.length);
    for (const topic of PLANE_TOPICS) expect(html).toContain(`>${ru.geometry.topicNames[topic]}<`);
    expect(html).toContain('касательные, хорды');
    expect(html).toContain('aria-pressed="true">Без конца<');
    expect(html).toContain('Реши задачу в уме или на бумаге и сверься с ответом');
  });

  it('ни одной темы — «Начать» недоступна и видна подсказка (FR-011)', () => {
    const html = render({ planeTopics: [] });
    expect(html).toMatch(/<button[^>]* disabled=""[^>]*>Начать</);
    expect(html).toContain('Выбери хотя бы одну тему');
    expect(render({ planeTopics: [] }, en)).toContain('Choose at least one topic');
  });

  it('раздел: «Школьная | 3D»; у «3D» — свои темы (019 US3)', () => {
    const html = render();
    expect(html).toContain('>Раздел<');
    expect(html).toContain('aria-pressed="true">Школьная<');
    expect(html).toContain('aria-pressed="false">3D<');
    expect(html).not.toContain('>Многогранники<');
    const solid = render({ geometrySection: 'solid' });
    expect(solid.match(/role="checkbox" aria-checked="true"/g)).toHaveLength(SOLID_TOPICS.length);
    expect(solid).toContain('>Тела вращения<');
    expect(solid).not.toContain('>Углы<');
    expect(render({ geometrySection: 'solid', solidTopics: [] })).toContain('Выбери хотя бы одну тему');
    expect(render({ geometrySection: 'solid', planeTopics: [] })).not.toContain('Выбери хотя бы одну тему');
  });

  it('сколько разобрано — по темам (US4)', () => {
    const html = render({}, ru, { total: 5, best: null, average: null, types: [{ type: 'circle', count: 5 }] });
    expect(html).toMatch(/class="stats__row"><span>Окружность<\/span><span class="stats__count">5</);
  });
});

describe('итог серии «Геометрии» (018 US4)', () => {
  it('условие и ответ каждой задачи', () => {
    const rng = mulberry32(6);
    const source = geometrySource({ ...SETTINGS, geometrySeries: true });
    let series = newTaskGame(source, rng);
    while (!isLast(series)) series = nextTask(toggleAnswer(series), source, rng);
    const html = renderToStaticMarkup(
      <SeriesSummary views={seriesViews(series)} timed={false} renderRow={(p) => <ProblemRow problem={p} s={ru} />} s={ru} onAgain={noop} onMenu={noop} />,
    );
    expect(html.match(/class="series__problem"/g)).toHaveLength(10);
    expect(html.match(/class="series__answer"/g)).toHaveLength(10);
    expect(problem.topic).toBe('triangles');
  });
});
