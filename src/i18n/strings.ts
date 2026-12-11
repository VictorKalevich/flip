import type { CardSetId } from '../domain/cardSets';

/** Русское склонение по числу: 1 карточка, 2 карточки, 5 карточек. */
function plural(n: number, one: string, few: string, many: string): string {
  const d10 = n % 10;
  const d100 = n % 100;
  if (d10 === 1 && d100 !== 11) return one;
  if (d10 >= 2 && d10 <= 4 && (d100 < 12 || d100 > 14)) return few;
  return many;
}

const ruCards = (n: number) => `${n} ${plural(n, 'карточка', 'карточки', 'карточек')}`;
const enCards = (n: number) => `${n} ${n === 1 ? 'card' : 'cards'}`;

export const ru = {
  appTitle: 'Flip',
  appSubtitle: 'Тренируем память',
  modeCards: 'Карточки',
  modeCardsText: 'Найди все пары',
  levelBadge: (level: number, cards: number) => `Уровень ${level} · ${ruCards(cards)}`,
  resetProgress: 'Начать с 1-го уровня',
  resetConfirm: 'Начать заново с 1-го уровня? Пройденные уровни сбросятся.',
  settings: 'Настройки',
  language: 'Язык',
  sound: 'Звук',
  pictures: 'Картинки',
  sets: {
    animals: 'Животные',
    food: 'Вкусное',
    transport: 'Транспорт',
    nature: 'Природа',
    play: 'Игры',
  } satisfies Record<CardSetId, string>,
  back: 'В меню',
  restart: 'Начать уровень заново',
  levelTitle: (level: number) => `Уровень ${level}`,
  gameStats: (moves: number, found: number, total: number) => `Ходы ${moves} · Пары ${found} / ${total}`,
  cardDown: (n: number, total: number) => `Карточка ${n} из ${total}, закрыта`,
  cardUp: (n: number, image: string) => `Карточка ${n}: ${image}`,
  cardMatched: (n: number, image: string) => `Карточка ${n}: ${image}, найдена`,
  announceMatch: 'Пара!',
  announceMiss: 'Не совпало',
  winTitle: (level: number) => `Уровень ${level} пройден!`,
  winMoves: (moves: number) => `Ходов: ${moves}`,
  winNext: (cards: number) => `Дальше: ${ruCards(cards)}`,
  nextLevel: 'Следующий уровень',
  toMenu: 'В меню',
  version: (version: string, build: string) => `Версия ${version} (${build})`,
};

export type Strings = typeof ru;

export const en: Strings = {
  appTitle: 'Flip',
  appSubtitle: 'Train your memory',
  modeCards: 'Cards',
  modeCardsText: 'Find all the pairs',
  levelBadge: (level, cards) => `Level ${level} · ${enCards(cards)}`,
  resetProgress: 'Start over from level 1',
  resetConfirm: 'Start over from level 1? Your progress will be reset.',
  settings: 'Settings',
  language: 'Language',
  sound: 'Sound',
  pictures: 'Pictures',
  sets: {
    animals: 'Animals',
    food: 'Food',
    transport: 'Transport',
    nature: 'Nature',
    play: 'Play',
  },
  back: 'Menu',
  restart: 'Restart level',
  levelTitle: (level) => `Level ${level}`,
  gameStats: (moves, found, total) => `Moves ${moves} · Pairs ${found} / ${total}`,
  cardDown: (n, total) => `Card ${n} of ${total}, face down`,
  cardUp: (n, image) => `Card ${n}: ${image}`,
  cardMatched: (n, image) => `Card ${n}: ${image}, matched`,
  announceMatch: 'Match!',
  announceMiss: 'No match',
  winTitle: (level) => `Level ${level} complete!`,
  winMoves: (moves) => `Moves: ${moves}`,
  winNext: (cards) => `Next: ${enCards(cards)}`,
  nextLevel: 'Next level',
  toMenu: 'Menu',
  version: (version, build) => `Version ${version} (${build})`,
};
