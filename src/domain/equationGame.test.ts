import { describe, expect, it } from 'vitest';
import { type EquationGame, type EquationOptions, RECENT_LIMIT, newEquationGame, nextEquation, toggleAnswer } from './equationGame';
import { EQUATION_LEVELS, EQUATION_TYPES, equationTokens } from './equations';
import { plainText } from './mathExpr';
import { mulberry32 } from './rng';

const ALL: EquationOptions = { equationTypes: EQUATION_TYPES, equationLevel: 'easy' };
const key = (g: EquationGame) => plainText(equationTokens(g.equation));

function play(options: EquationOptions, count: number, seed = 1): EquationGame[] {
  const rng = mulberry32(seed);
  const games = [newEquationGame(options, rng)];
  while (games.length < count) games.push(nextEquation(games[games.length - 1]!, options, rng));
  return games;
}

describe('ход игры «Уравнения» (007)', () => {
  it('первое уравнение — номер 1, ответ скрыт', () => {
    const g = newEquationGame(ALL, mulberry32(1));
    expect(g).toMatchObject({ number: 1, revealed: false });
    expect(g.recent).toEqual([key(g)]);
  });

  it('ответ показывается и скрывается, уравнение не меняется (FR-008)', () => {
    const g = newEquationGame(ALL, mulberry32(1));
    const shown = toggleAnswer(g);
    expect(shown).toEqual({ ...g, revealed: true });
    expect(toggleAnswer(shown)).toEqual(g);
  });

  it('следующее — новое уравнение, номер +1, ответ скрыт', () => {
    const rng = mulberry32(1);
    const g = toggleAnswer(newEquationGame(ALL, rng));
    const next = nextEquation(g, ALL, rng);
    expect(next).toMatchObject({ number: 2, revealed: false });
    expect(key(next)).not.toBe(key(g));
  });

  it('только отмеченные типы; один тип не идёт подряд, если отмечено несколько (FR-007)', () => {
    const games = play({ equationTypes: ['linear', 'logarithmic', 'radical'], equationLevel: 'hard' }, 200);
    const types = games.map((g) => g.equation.type);
    expect(new Set(types)).toEqual(new Set(['linear', 'logarithmic', 'radical']));
    expect(types.filter((t, i) => t === types[i - 1])).toEqual([]);
  });

  it('все отмеченные типы встречаются, у каждого — выбранная сложность', () => {
    expect(new Set(play(ALL, 100).map((g) => g.equation.type))).toEqual(new Set(EQUATION_TYPES));
    const fractions = play({ ...ALL, equationLevel: 'hard' }, 300).filter((g) => g.equation.roots.some((r) => r.d > 1));
    expect(fractions.length).toBeGreaterThan(0);
  });

  it.each(EQUATION_TYPES.flatMap((type) => EQUATION_LEVELS.map((level) => [type, level] as const)))(
    'один тип — %s, %s: нет повторов среди последних 10 (FR-007)',
    (type, level) => {
      const games = play({ equationTypes: [type], equationLevel: level }, 200);
      expect(new Set(games.map((g) => g.equation.type))).toEqual(new Set([type]));
      const keys = games.map(key);
      expect(keys.filter((k, i) => keys.slice(Math.max(0, i - RECENT_LIMIT), i).includes(k))).toEqual([]);
      expect(Math.max(...games.map((g) => g.recent.length))).toBe(RECENT_LIMIT);
    },
  );

  it('выбор заканчивается при любой случайности', () => {
    const stuck = () => 0;
    const g = newEquationGame(ALL, stuck);
    expect(nextEquation(g, { ...ALL, equationTypes: ['linear'] }, stuck).number).toBe(2);
  });
});
