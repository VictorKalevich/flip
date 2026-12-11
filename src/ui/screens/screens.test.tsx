import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CARD_SETS } from '../../domain/cardSets';
import { flip, newGame } from '../../domain/memoryGame';
import { mulberry32 } from '../../domain/rng';
import { en, ru } from '../../i18n/strings';
import { Celebration } from '../components/Celebration';
import { MemoryCard } from '../components/MemoryCard';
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
