import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CARD_SETS } from '../../domain/cardSets';
import { MEMORIZE_MS, check, newRound, placeColor, tapSlot, tick } from '../../domain/colorMemory';
import { flip, newGame } from '../../domain/memoryGame';
import { mulberry32 } from '../../domain/rng';
import type { Settings } from '../../domain/settings';
import { en, ru } from '../../i18n/strings';
import { Celebration } from '../components/Celebration';
import { MemoryCard } from '../components/MemoryCard';
import { CardsModeScreen } from './CardsModeScreen';
import { ColorsModeScreen } from './ColorsModeScreen';
import { ColorsScreen } from './ColorsScreen';
import { HomeScreen } from './HomeScreen';

const noop = () => undefined;

const SETTINGS: Settings = { lang: 'ru', sound: true, cardSet: 'food', memorizeSeconds: 30, colorCount: 10, extraColors: true, uniqueColors: true };

describe('HomeScreen (004 FR-001)', () => {
  const render = (level: number, s = ru, patch: Partial<Settings> = {}) =>
    renderToStaticMarkup(
      <HomeScreen
        s={s}
        settings={{ ...SETTINGS, lang: s === ru ? 'ru' : 'en', ...patch }}
        progress={{ level }}
        onOpenCards={noop}
        onOpenColors={noop}
        onSettingsChange={noop}
      />,
    );

  it('сверху глобальные настройки — язык и звук, ниже игры', () => {
    const html = render(3);
    for (const label of ['Язык', 'Звук', 'Русский', 'English']) expect(html).toContain(label);
    expect(html).toContain('role="switch" class="switch" aria-checked="true"');
    expect(html.indexOf('Настройки')).toBeLessThan(html.indexOf('Игры'));
    expect(html.indexOf('Звук')).toBeLessThan(html.indexOf('mode-tile'));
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
    expect(html.match(/class="panel mode-tile"/g)).toHaveLength(2);
    expect(html).toContain('Уровень 3 · 24 карточки');
    expect(html).toContain('Показ 30 с · ответ 1 мин');
    expect(html).toContain('Запомни полоску из 10 цветов');
    expect(render(3, en, { colorCount: 14 })).toContain('Remember a strip of 14 colors');
  });

  it('английский интерфейс', () => {
    const html = render(1, en);
    expect(html).toContain('Level 1 · 16 cards');
    expect(html).toContain('Games');
    expect(html).not.toContain('Настройки');
  });
});

describe('CardsModeScreen (004 FR-003)', () => {
  const render = (level: number, resumable: boolean) =>
    renderToStaticMarkup(
      <CardsModeScreen
        s={ru}
        cardSet="food"
        progress={{ level }}
        resumable={resumable}
        onCardSetChange={noop}
        onResetProgress={noop}
        onPlay={noop}
        onBack={noop}
      />,
    );

  it('уровень, выбор картинок, «Играть»', () => {
    const html = render(3, false);
    expect(html).toContain('Уровень 3 · 24 карточки');
    expect(html).toContain('Настройки режима');
    expect(html.match(/class="set-tile"/g)).toHaveLength(CARD_SETS.length);
    expect(html).toMatch(/aria-pressed="true"[^>]*>(<span[^>]*>.*?<\/span>)*<span class="set-tile__name">Вкусное/);
    expect(html).toContain('Начать с 1-го уровня');
    expect(html).toContain('>Играть<');
    expect(html).toContain('aria-label="В меню"');
  });

  it('начатое поле — «Продолжить»; на уровне 1 нет сброса', () => {
    const html = render(1, true);
    expect(html).toContain('>Продолжить<');
    expect(html).not.toContain('Начать с 1-го уровня');
  });
});

describe('ColorsModeScreen (004 FR-005, 005 FR-001)', () => {
  const render = (settings = SETTINGS, s = ru) =>
    renderToStaticMarkup(<ColorsModeScreen s={s} settings={settings} onSettingsChange={noop} onStart={noop} onBack={noop} />);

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
    expect(html.match(/class="segmented__item"/g)).toHaveLength(10);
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
  const game = newGame(2, 30, mulberry32(1));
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
    renderToStaticMarkup(<ColorsScreen s={ru} soundOn={false} options={SETTINGS} onBack={noop} onMenu={noop} initialRound={r} initialNow={now} />);

  it('показ: пример с номерами, неактивная палитра, отсчёт', () => {
    const html = render();
    expect(html).toContain('Запомни цвета · 0:13');
    expect(html.match(/role="img"/g)).toHaveLength(10);
    expect(html).toContain(`aria-label="1: ${ru.colorNames[round.sample[0]!]}"`);
    expect(html).toContain('palette tray palette--inactive');
    expect(html.match(/class="swatch-btn"/g)).toHaveLength(12);
    expect(html).toContain('color-actions color-actions--hidden');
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

describe('Celebration', () => {
  it('номер уровня, ходы, следующее поле и кнопки (FR-009)', () => {
    const html = renderToStaticMarkup(
      <Celebration level={1} moves={11} nextCards={20} s={ru} onNext={noop} onMenu={noop} />,
    );
    for (const text of ['Уровень 1 пройден!', 'Ходов: 11', 'Дальше: 20 карточек', 'Следующий уровень', 'В меню'])
      expect(html).toContain(text);
    expect(html.match(/class="balloon"/g)?.length).toBeGreaterThanOrEqual(10);
  });
});
