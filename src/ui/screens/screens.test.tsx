import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CARD_SETS } from '../../domain/cardSets';
import { MEMORIZE_MS, check, newRound, placeColor, tick } from '../../domain/colorMemory';
import { flip, newGame } from '../../domain/memoryGame';
import { mulberry32 } from '../../domain/rng';
import { en, ru } from '../../i18n/strings';
import { Celebration } from '../components/Celebration';
import { MemoryCard } from '../components/MemoryCard';
import { ColorsScreen } from './ColorsScreen';
import { HomeScreen } from './HomeScreen';

const noop = () => undefined;

describe('HomeScreen', () => {
  const render = (level: number, s = ru) =>
    renderToStaticMarkup(
      <HomeScreen
        s={s}
        settings={{ lang: s === ru ? 'ru' : 'en', sound: true, cardSet: 'food' }}
        progress={{ level }}
        onPlayCards={noop}
        onPlayColors={noop}
        onResetProgress={noop}
        onSettingsChange={noop}
      />,
    );

  it('плитка «Карточки» с уровнем и числом карточек, настройки (FR-001)', () => {
    const html = render(3);
    expect(html).toContain('Карточки');
    expect(html).toContain('Уровень 3 · 24 карточки');
    expect(html).toContain('Начать с 1-го уровня');
    for (const label of ['Язык', 'Звук', 'Картинки', 'Русский', 'English']) expect(html).toContain(label);
    expect(html).toContain('role="switch" class="switch" aria-checked="true"');
    expect(html.match(/class="set-tile"/g)).toHaveLength(CARD_SETS.length);
    expect(html).toMatch(/aria-pressed="true"[^>]*>(<span[^>]*>.*?<\/span>)*<span class="set-tile__name">Вкусное/);
  });

  it('плитка режима «Цвета» (002 FR-001)', () => {
    const html = render(1);
    expect(html).toContain('Цвета');
    expect(html).toContain('Запомни полоску из 10 цветов');
    expect(html.match(/class="panel mode-tile"/g)).toHaveLength(2);
  });

  it('на уровне 1 нет кнопки сброса прогресса', () => {
    expect(render(1)).not.toContain('Начать с 1-го уровня');
  });

  it('английский интерфейс', () => {
    const html = render(1, en);
    expect(html).toContain('Level 1 · 16 cards');
    expect(html).toContain('Settings');
    expect(html).not.toContain('Настройки');
  });
});

describe('MemoryCard — подписи для VoiceOver (FR-020)', () => {
  const game = newGame(2, 30, mulberry32(1));
  const render = (g = game, index = 0) =>
    renderToStaticMarkup(
      <MemoryCard index={index} total={4} card={g.cards[index]!} image="🦊" miss={false} s={ru} onFlip={noop} />,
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
});

describe('ColorsScreen (002)', () => {
  const T0 = 5_000_000;
  const round = newRound(mulberry32(4), T0);
  const render = (r = round, now = T0 + 2000) =>
    renderToStaticMarkup(<ColorsScreen s={ru} soundOn={false} onMenu={noop} initialRound={r} initialNow={now} />);

  it('показ: пример с номерами, неактивная палитра, отсчёт', () => {
    const html = render();
    expect(html).toContain('Запомни цвета · 0:08');
    expect(html.match(/role="img"/g)).toHaveLength(10);
    expect(html).toContain(`aria-label="1: ${ru.colorNames[round.sample[0]!]}"`);
    expect(html).toContain('palette palette--inactive');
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
