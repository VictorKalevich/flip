import { type Rng, sample, shuffle } from './rng';

// Правила «Карточек» (specs/001-memory-cards/data-model.md, MemoryGame; пары и тройки — фича 012). Нет изменений —
// возвращается тот же объект, чтобы интерфейс не перерисовывался и не играл звук.

export type CardState = 'down' | 'up' | 'matched';
/** Сколько одинаковых карточек в группе: пара или тройка. */
export type GroupSize = 2 | 3;

export interface Card {
  /** Позиция при раздаче — уникальна в партии. */
  id: number;
  /** Индекс картинки в наборе; одинаков ровно у одной группы партии. */
  face: number;
  state: CardState;
}

export interface MemoryGame {
  cards: readonly Card[];
  /** Открытые ненайденные карточки текущего хода; последняя отличается — несовпадение ждёт закрытия. */
  open: readonly number[];
  moves: number;
  /** Найдено групп и сколько их всего. */
  found: number;
  total: number;
  groupSize: GroupSize;
  moveLimit: number | null;
}

export type FlipOutcome = 'none' | 'flip' | 'match' | 'miss' | 'win';

interface NewGameOptions {
  groups: number;
  groupSize: GroupSize;
  /** Сколько картинок в наборе. */
  images: number;
  moveLimit: number | null;
}

export function newGame({ groups, groupSize, images, moveLimit }: NewGameOptions, rng: Rng): MemoryGame {
  const faces = sample(
    Array.from({ length: images }, (_, i) => i),
    groups,
    rng,
  );
  const deck = shuffle(
    Array.from({ length: groupSize }, () => faces).flat(),
    rng,
  );
  return {
    cards: deck.map((face, id) => ({ id, face, state: 'down' })),
    open: [],
    moves: 0,
    found: 0,
    total: groups,
    groupSize,
    moveLimit,
  };
}

export const isWon = (game: MemoryGame) => game.found === game.total;

/** Ходы закончились раньше карточек. */
export const isLost = (game: MemoryGame) => game.moveLimit !== null && game.moves >= game.moveLimit && !isWon(game);

/** Есть что терять: ход или открытая карточка. */
export const isStarted = (game: MemoryGame) => game.moves > 0 || game.open.length > 0;

const isSameFace = (game: MemoryGame, a: number, b: number) => game.cards[a]!.face === game.cards[b]!.face;

export const isMismatchPending = (game: MemoryGame) =>
  game.open.length > 1 && !isSameFace(game, game.open[0]!, game.open[game.open.length - 1]!);

function withStates(cards: readonly Card[], indices: readonly number[], state: CardState): Card[] {
  return cards.map((c, i) => (indices.includes(i) ? { ...c, state } : c));
}

export function hideMismatch(game: MemoryGame): MemoryGame {
  if (!isMismatchPending(game)) return game;
  return { ...game, cards: withStates(game.cards, game.open, 'down'), open: [] };
}

export function flip(game: MemoryGame, index: number): MemoryGame {
  if (isMismatchPending(game) && game.open.includes(index)) return hideMismatch(game);
  if (isWon(game) || isLost(game) || game.cards[index]?.state !== 'down') return game;
  const g = hideMismatch(game);
  const open = [...g.open, index];
  if (!isSameFace(g, open[0]!, index)) {
    return { ...g, cards: withStates(g.cards, [index], 'up'), open, moves: g.moves + 1 };
  }
  if (open.length < g.groupSize) {
    return { ...g, cards: withStates(g.cards, [index], 'up'), open };
  }
  return { ...g, cards: withStates(g.cards, open, 'matched'), open: [], moves: g.moves + 1, found: g.found + 1 };
}

export function flipOutcome(prev: MemoryGame, next: MemoryGame): FlipOutcome {
  if (prev === next) return 'none';
  if (next.found > prev.found) return isWon(next) ? 'win' : 'match';
  if (isMismatchPending(next)) return 'miss';
  return 'flip';
}
