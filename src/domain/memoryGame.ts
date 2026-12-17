import { type Rng, sample, shuffle } from './rng';

// Правила «Карточек» (specs/001-memory-cards/data-model.md, MemoryGame). Нет изменений — возвращается тот же
// объект, чтобы интерфейс не перерисовывался и не играл звук.

export type CardState = 'down' | 'up' | 'matched';

export interface Card {
  /** Позиция при раздаче — уникальна в партии. */
  id: number;
  /** Индекс картинки в наборе; ровно у двух карточек партии. */
  face: number;
  state: CardState;
}

export interface MemoryGame {
  cards: readonly Card[];
  /** Открытые ненайденные карточки текущего хода (0–2); две — несовпадение ждёт закрытия. */
  open: readonly number[];
  moves: number;
  pairsFound: number;
  totalPairs: number;
}

export type FlipOutcome = 'none' | 'flip' | 'match' | 'miss' | 'win';

export function newGame(pairs: number, imageCount: number, rng: Rng): MemoryGame {
  const faces = sample(
    Array.from({ length: imageCount }, (_, i) => i),
    pairs,
    rng,
  );
  const deck = shuffle([...faces, ...faces], rng);
  return {
    cards: deck.map((face, id) => ({ id, face, state: 'down' })),
    open: [],
    moves: 0,
    pairsFound: 0,
    totalPairs: pairs,
  };
}

export const isWon = (game: MemoryGame) => game.pairsFound === game.totalPairs;

export const isMismatchPending = (game: MemoryGame) => game.open.length === 2;

function withStates(cards: readonly Card[], indices: readonly number[], state: CardState): Card[] {
  return cards.map((c, i) => (indices.includes(i) ? { ...c, state } : c));
}

export function hideMismatch(game: MemoryGame): MemoryGame {
  if (!isMismatchPending(game)) return game;
  return { ...game, cards: withStates(game.cards, game.open, 'down'), open: [] };
}

export function flip(game: MemoryGame, index: number): MemoryGame {
  if (isMismatchPending(game) && game.open.includes(index)) return hideMismatch(game);
  if (isWon(game) || game.cards[index]?.state !== 'down') return game;
  const g = hideMismatch(game);
  if (g.open.length === 0) {
    return { ...g, cards: withStates(g.cards, [index], 'up'), open: [index] };
  }
  const first = g.open[0]!;
  const moves = g.moves + 1;
  if (g.cards[first]!.face === g.cards[index]!.face) {
    return {
      ...g,
      cards: withStates(g.cards, [first, index], 'matched'),
      open: [],
      moves,
      pairsFound: g.pairsFound + 1,
    };
  }
  return { ...g, cards: withStates(g.cards, [index], 'up'), open: [first, index], moves };
}

export function flipOutcome(prev: MemoryGame, next: MemoryGame): FlipOutcome {
  if (prev === next) return 'none';
  if (next.pairsFound > prev.pairsFound) return isWon(next) ? 'win' : 'match';
  if (isMismatchPending(next)) return 'miss';
  return 'flip';
}
