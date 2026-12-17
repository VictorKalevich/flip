import { describe, expect, it } from 'vitest';
import {
  type GroupSize,
  type MemoryGame,
  flip,
  flipOutcome,
  hideMismatch,
  isLost,
  isMismatchPending,
  isStarted,
  isWon,
  newGame,
} from './memoryGame';
import { mulberry32 } from './rng';

/** Партия с заданной раскладкой картинок, все карточки закрыты. */
function dealt(faces: number[], groupSize: GroupSize = 2, moveLimit: number | null = null): MemoryGame {
  return {
    cards: faces.map((face, id) => ({ id, face, state: 'down' })),
    open: [],
    moves: 0,
    found: 0,
    total: faces.length / groupSize,
    groupSize,
    moveLimit,
  };
}

const states = (g: MemoryGame) => g.cards.map((c) => c.state);
const pairs = (groups: number, images: number) => ({ groups, groupSize: 2, images, moveLimit: null }) as const;

describe('newGame', () => {
  it.each([2, 3] as const)('раздаёт группы по %i закрытыми карточками (FR-002, 012 FR-006)', (groupSize) => {
    const g = newGame({ groups: 8, groupSize, images: 30, moveLimit: 50 }, mulberry32(1));
    expect(g.cards).toHaveLength(8 * groupSize);
    expect(g.cards.map((c) => c.id)).toEqual(Array.from({ length: 8 * groupSize }, (_, i) => i));
    expect(g.cards.every((c) => c.state === 'down')).toBe(true);
    expect(g).toMatchObject({ open: [], moves: 0, found: 0, total: 8, groupSize, moveLimit: 50 });

    const counts = new Map<number, number>();
    for (const c of g.cards) counts.set(c.face, (counts.get(c.face) ?? 0) + 1);
    expect(counts.size).toBe(8);
    for (const [face, n] of counts) {
      expect(n).toBe(groupSize);
      expect(face).toBeGreaterThanOrEqual(0);
      expect(face).toBeLessThan(30);
    }
  });

  it('перемешивает: одно зерно — одна раскладка, разные — разные', () => {
    const faces = (seed: number) => newGame(pairs(12, 30), mulberry32(seed)).cards.map((c) => c.face);
    expect(faces(5)).toEqual(faces(5));
    expect(faces(5)).not.toEqual(faces(6));
    const sorted = [...faces(5)].sort((a, b) => a - b);
    expect(faces(5)).not.toEqual(sorted);
  });

  it('картинок меньше, чем пар, — ошибка', () => {
    expect(() => newGame(pairs(9, 8), mulberry32(1))).toThrow();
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
    expect(g).toMatchObject({ open: [], moves: 1, found: 1 });
    expect(isMismatchPending(g)).toBe(false);
  });

  it('не совпали — обе открыты и ждут закрытия (FR-006)', () => {
    const g = flip(flip(dealt([0, 1, 0, 1]), 0), 1);
    expect(states(g)).toEqual(['up', 'up', 'down', 'down']);
    expect(g).toMatchObject({ open: [0, 1], moves: 1, found: 0 });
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
    expect(g).toMatchObject({ open: [], moves: 1, found: 0 });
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
    expect(g).toMatchObject({ moves: 2, found: 2, open: [] });
    expect(flip(g, 0)).toBe(g);
  });
});

describe('тройки (012 US5)', () => {
  const start = () => dealt([0, 1, 0, 1, 0, 1], 3);

  it('три одинаковые — найдены, один ход', () => {
    const two = flip(flip(start(), 0), 2);
    expect(states(two)).toEqual(['up', 'down', 'up', 'down', 'down', 'down']);
    expect(two).toMatchObject({ open: [0, 2], moves: 0, found: 0 });
    expect(isMismatchPending(two)).toBe(false);
    const three = flip(two, 4);
    expect(states(three)).toEqual(['matched', 'down', 'matched', 'down', 'matched', 'down']);
    expect(three).toMatchObject({ open: [], moves: 1, found: 1 });
  });

  it('вторая отличается — ход закончен сразу', () => {
    const g = flip(flip(start(), 0), 1);
    expect(isMismatchPending(g)).toBe(true);
    expect(g).toMatchObject({ open: [0, 1], moves: 1 });
    expect(states(hideMismatch(g)).every((state) => state === 'down')).toBe(true);
  });

  it('третья отличается — закрываются все три', () => {
    const g = flip(flip(flip(start(), 0), 2), 1);
    expect(isMismatchPending(g)).toBe(true);
    expect(g).toMatchObject({ open: [0, 2, 1], moves: 1, found: 0 });
    const next = flip(g, 3);
    expect(next).toMatchObject({ open: [3], moves: 1 });
    expect(states(next)).toEqual(['down', 'down', 'down', 'up', 'down', 'down']);
  });

  it('нажатие на открытую, пока ищется третья, ничего не меняет', () => {
    const two = flip(flip(start(), 0), 2);
    expect(flip(two, 0)).toBe(two);
  });
});

describe('лимит ходов (012 FR-005)', () => {
  it('исчерпан, а пары остались — проиграно, карточки больше не открываются', () => {
    let g = flip(flip(dealt([0, 1, 0, 1], 2, 1), 0), 1);
    expect(isLost(g)).toBe(true);
    expect(flip(g, 2)).toBe(g);
    g = hideMismatch(g);
    expect(states(g)).toEqual(['down', 'down', 'down', 'down']);
    expect(isLost(g)).toBe(true);
    expect(flip(g, 2)).toBe(g);
  });

  it('последняя пара последним ходом — победа', () => {
    let g = dealt([0, 1, 0, 1], 2, 2);
    for (const i of [0, 2, 1, 3]) g = flip(g, i);
    expect(isWon(g)).toBe(true);
    expect(isLost(g)).toBe(false);
  });

  it('без лимита проиграть нельзя', () => {
    let g = dealt([0, 1, 0, 1]);
    for (let i = 0; i < 100; i++) g = hideMismatch(flip(flip(g, 0), 1));
    expect(g.moves).toBe(100);
    expect(isLost(g)).toBe(false);
  });
});

describe('isStarted', () => {
  it('есть ход или открытая карточка', () => {
    const g = dealt([0, 1, 0, 1]);
    expect(isStarted(g)).toBe(false);
    expect(isStarted(flip(g, 0))).toBe(true);
    expect(isStarted(hideMismatch(flip(flip(g, 0), 1)))).toBe(true);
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
  it('открытых не больше группы, счётчики согласованы', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = mulberry32(seed);
      const groupSize = rng() < 0.5 ? 2 : 3;
      let g = newGame({ groups: 1 + Math.floor(rng() * 24), groupSize, images: 30, moveLimit: null }, rng);
      for (let step = 0; step < 300; step++) {
        const prev = g;
        g = rng() < 0.15 ? hideMismatch(g) : flip(g, Math.floor(rng() * g.cards.length));
        const up = g.cards.filter((c) => c.state === 'up').length;
        const matched = g.cards.filter((c) => c.state === 'matched').length;
        expect(g.open.length).toBeLessThanOrEqual(groupSize);
        expect(up).toBe(g.open.length);
        for (const i of g.open) expect(g.cards[i]!.state).toBe('up');
        expect(matched).toBe(groupSize * g.found);
        expect(g.moves).toBeGreaterThanOrEqual(g.found);
        expect(g.moves - prev.moves).toBeGreaterThanOrEqual(0);
        expect(g.moves - prev.moves).toBeLessThanOrEqual(1);
      }
    }
  });

  it('игрок с идеальной памятью всегда доходит до победы', () => {
    for (let seed = 1; seed <= 50; seed++) {
      let g = newGame(pairs(24, 30), mulberry32(seed));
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
      expect(g.found).toBe(24);
    }
  });
});
