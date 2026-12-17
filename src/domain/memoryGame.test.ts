import { describe, expect, it } from 'vitest';
import {
  type MemoryGame,
  flip,
  flipOutcome,
  hideMismatch,
  isMismatchPending,
  isWon,
  newGame,
} from './memoryGame';
import { mulberry32 } from './rng';

/** Партия с заданной раскладкой картинок, все карточки закрыты. */
function dealt(faces: number[]): MemoryGame {
  return {
    cards: faces.map((face, id) => ({ id, face, state: 'down' })),
    open: [],
    moves: 0,
    pairsFound: 0,
    totalPairs: faces.length / 2,
  };
}

const states = (g: MemoryGame) => g.cards.map((c) => c.state);

describe('newGame', () => {
  it('раздаёт пары закрытыми карточками (FR-002)', () => {
    const g = newGame(8, 30, mulberry32(1));
    expect(g.cards).toHaveLength(16);
    expect(g.cards.map((c) => c.id)).toEqual(Array.from({ length: 16 }, (_, i) => i));
    expect(g.cards.every((c) => c.state === 'down')).toBe(true);
    expect(g).toMatchObject({ open: [], moves: 0, pairsFound: 0, totalPairs: 8 });

    const counts = new Map<number, number>();
    for (const c of g.cards) counts.set(c.face, (counts.get(c.face) ?? 0) + 1);
    expect(counts.size).toBe(8);
    for (const [face, n] of counts) {
      expect(n).toBe(2);
      expect(face).toBeGreaterThanOrEqual(0);
      expect(face).toBeLessThan(30);
    }
  });

  it('перемешивает: одно зерно — одна раскладка, разные — разные', () => {
    const faces = (seed: number) => newGame(12, 30, mulberry32(seed)).cards.map((c) => c.face);
    expect(faces(5)).toEqual(faces(5));
    expect(faces(5)).not.toEqual(faces(6));
    const sorted = [...faces(5)].sort((a, b) => a - b);
    expect(faces(5)).not.toEqual(sorted);
  });

  it('картинок меньше, чем пар, — ошибка', () => {
    expect(() => newGame(9, 8, mulberry32(1))).toThrow();
  });
});

describe('flip', () => {
  it('первая карточка хода открывается, ход не засчитан (FR-003, FR-004)', () => {
    const g = flip(dealt([0, 1, 0, 1]), 2);
    expect(states(g)).toEqual(['down', 'down', 'up', 'down']);
    expect(g.open).toEqual([2]);
    expect(g.moves).toBe(0);
  });

  it('совпали — обе найдены, ход завершён (FR-005)', () => {
    const g = flip(flip(dealt([0, 1, 0, 1]), 0), 2);
    expect(states(g)).toEqual(['matched', 'down', 'matched', 'down']);
    expect(g).toMatchObject({ open: [], moves: 1, pairsFound: 1 });
    expect(isMismatchPending(g)).toBe(false);
  });

  it('не совпали — обе открыты и ждут закрытия (FR-006)', () => {
    const g = flip(flip(dealt([0, 1, 0, 1]), 0), 1);
    expect(states(g)).toEqual(['up', 'up', 'down', 'down']);
    expect(g).toMatchObject({ open: [0, 1], moves: 1, pairsFound: 0 });
    expect(isMismatchPending(g)).toBe(true);
  });

  it('нажатие на закрытую во время несовпадения закрывает пару и начинает новый ход', () => {
    const miss = flip(flip(dealt([0, 1, 0, 1]), 0), 1);
    const g = flip(miss, 3);
    expect(states(g)).toEqual(['down', 'down', 'down', 'up']);
    expect(g).toMatchObject({ open: [3], moves: 1 });
  });

  it.each([0, 1])('нажатие на карточку %i из несовпавшей пары закрывает пару, ход не тратится (FR-006)', (index) => {
    const miss = flip(flip(dealt([0, 1, 0, 1]), 0), 1);
    const g = flip(miss, index);
    expect(states(g)).toEqual(['down', 'down', 'down', 'down']);
    expect(g).toMatchObject({ open: [], moves: 1, pairsFound: 0 });
    expect(flipOutcome(miss, g)).toBe('flip');
  });

  it('нажатие на единственную открытую или найденную ничего не меняет (FR-007)', () => {
    const one = flip(dealt([0, 1, 0, 1]), 0);
    expect(flip(one, 0)).toBe(one);

    const matched = flip(flip(dealt([0, 1, 0, 1]), 0), 2);
    expect(flip(matched, 0)).toBe(matched);
    expect(flip(matched, 2)).toBe(matched);

    const missAfterMatch = flip(flip(flip(flip(dealt([0, 1, 0, 1, 2, 2]), 0), 2), 1), 4);
    expect(isMismatchPending(missAfterMatch)).toBe(true);
    expect(flip(missAfterMatch, 0)).toBe(missAfterMatch);
  });

  it('индекс вне поля ничего не меняет', () => {
    const g = dealt([0, 1, 0, 1]);
    expect(flip(g, -1)).toBe(g);
    expect(flip(g, 4)).toBe(g);
    expect(flip(g, 1.5)).toBe(g);
  });

  it('последняя пара — партия выиграна, дальше ничего не меняется', () => {
    let g = dealt([0, 1, 0, 1]);
    for (const i of [0, 2, 1]) g = flip(g, i);
    expect(isWon(g)).toBe(false);
    g = flip(g, 3);
    expect(isWon(g)).toBe(true);
    expect(g).toMatchObject({ moves: 2, pairsFound: 2, open: [] });
    expect(flip(g, 0)).toBe(g);
  });
});

describe('hideMismatch', () => {
  it('закрывает несовпавшую пару', () => {
    const g = hideMismatch(flip(flip(dealt([0, 1, 0, 1]), 0), 1));
    expect(states(g)).toEqual(['down', 'down', 'down', 'down']);
    expect(g).toMatchObject({ open: [], moves: 1 });
  });

  it('без несовпадения — то же состояние', () => {
    const g0 = dealt([0, 1, 0, 1]);
    expect(hideMismatch(g0)).toBe(g0);
    const g1 = flip(g0, 0);
    expect(hideMismatch(g1)).toBe(g1);
  });
});

describe('flipOutcome', () => {
  it('различает нажатие без изменений, переворот, пару, несовпадение и победу', () => {
    const g0 = dealt([0, 1, 0, 1]);
    const g1 = flip(g0, 0);
    expect(flipOutcome(g0, g0)).toBe('none');
    expect(flipOutcome(g0, g1)).toBe('flip');
    expect(flipOutcome(g1, flip(g1, 1))).toBe('miss');
    const g2 = flip(g1, 2);
    expect(flipOutcome(g1, g2)).toBe('match');
    const g3 = flip(g2, 1);
    expect(flipOutcome(g3, flip(g3, 3))).toBe('win');
    const miss = flip(g1, 1);
    expect(flipOutcome(miss, flip(miss, 3))).toBe('flip');
  });
});

describe('инварианты на случайных нажатиях (SC-006)', () => {
  it('не больше двух открытых ненайденных, счётчики согласованы', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = mulberry32(seed);
      let g = newGame(1 + Math.floor(rng() * 24), 30, rng);
      for (let step = 0; step < 300; step++) {
        const prev = g;
        g = rng() < 0.15 ? hideMismatch(g) : flip(g, Math.floor(rng() * g.cards.length));
        const up = g.cards.filter((c) => c.state === 'up').length;
        const matched = g.cards.filter((c) => c.state === 'matched').length;
        expect(g.open.length).toBeLessThanOrEqual(2);
        expect(up).toBe(g.open.length);
        for (const i of g.open) expect(g.cards[i]!.state).toBe('up');
        expect(matched).toBe(2 * g.pairsFound);
        expect(g.moves).toBeGreaterThanOrEqual(g.pairsFound);
        expect(g.moves - prev.moves).toBeGreaterThanOrEqual(0);
        expect(g.moves - prev.moves).toBeLessThanOrEqual(1);
      }
    }
  });

  it('игрок с идеальной памятью всегда доходит до победы', () => {
    for (let seed = 1; seed <= 50; seed++) {
      let g = newGame(24, 30, mulberry32(seed));
      const memory = new Map<number, number>(); // индекс → картинка
      for (let turn = 0; turn < 100 && !isWon(g); turn++) {
        const first = g.cards.findIndex((c) => c.state === 'down');
        g = flip(g, first);
        memory.set(first, g.cards[first]!.face);
        const down = (i: number) => i !== first && g.cards[i]!.state === 'down';
        const known = [...memory].find(([i, face]) => down(i) && face === g.cards[first]!.face);
        const second = known ? known[0] : g.cards.findIndex((_, i) => down(i) && !memory.has(i));
        g = flip(g, second);
        memory.set(second, g.cards[second]!.face);
        if (isMismatchPending(g)) g = hideMismatch(g);
      }
      expect(isWon(g)).toBe(true);
      expect(g.pairsFound).toBe(24);
    }
  });
});
