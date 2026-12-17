import { describe, expect, it } from 'vitest';
import { type EquationGame, type EquationOptions, equationSource } from './equationGame';
import { EQUATION_LEVELS, EQUATION_TYPES, equationLines } from './equations';
import { plainText } from './mathExpr';
import { type Rng, mulberry32 } from './rng';
import {
  RECENT_LIMIT,
  SERIES_LENGTH,
  addThinking,
  isLast,
  newTaskGame,
  nextTask,
  previousTask as previousEquation,
  seriesViews,
  toggleAnswer,
} from './taskGame';

const ALL: EquationOptions = { equationTypes: EQUATION_TYPES, equationLevel: 'easy', equationSeries: false };
const key = (g: EquationGame) => equationLines(g.task).map(plainText).join('; ');
const newEquationGame = (options: EquationOptions, rng: Rng) => newTaskGame(equationSource(options), rng);
const nextEquation = (game: EquationGame, options: EquationOptions, rng: Rng) => nextTask(game, equationSource(options), rng);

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
    expect(shown).toEqual({ ...g, revealed: true, counted: true });
    expect(toggleAnswer(shown)).toEqual({ ...g, counted: true });
  });

  it('следующее — новое уравнение, номер +1, ответ скрыт', () => {
    const rng = mulberry32(1);
    const g = toggleAnswer(newEquationGame(ALL, rng));
    const next = nextEquation(g, ALL, rng);
    expect(next).toMatchObject({ number: 2, revealed: false });
    expect(key(next)).not.toBe(key(g));
  });

  it('только отмеченные типы; один тип не идёт подряд, если отмечено несколько (FR-007)', () => {
    const games = play({ ...ALL, equationTypes: ['linear', 'logarithmic', 'radical'], equationLevel: 'hard' }, 200);
    const types = games.map((g) => g.task.type);
    expect(new Set(types)).toEqual(new Set(['linear', 'logarithmic', 'radical']));
    expect(types.filter((t, i) => t === types[i - 1])).toEqual([]);
  });

  it('все отмеченные типы встречаются, у каждого — выбранная сложность', () => {
    expect(new Set(play(ALL, 100).map((g) => g.task.type))).toEqual(new Set(EQUATION_TYPES));
    const fractions = play({ ...ALL, equationLevel: 'hard' }, 300).filter((g) => g.task.roots.some((r) => r.d > 1));
    expect(fractions.length).toBeGreaterThan(0);
  });

  it.each(EQUATION_TYPES.flatMap((type) => EQUATION_LEVELS.map((level) => [type, level] as const)))(
    'один тип — %s, %s: нет повторов среди последних 10 (FR-007)',
    (type, level) => {
      const games = play({ ...ALL, equationTypes: [type], equationLevel: level }, 200);
      expect(new Set(games.map((g) => g.task.type))).toEqual(new Set([type]));
      const keys = games.map(key);
      expect(keys.filter((k, i) => keys.slice(Math.max(0, i - RECENT_LIMIT), i).includes(k))).toEqual([]);
      expect(Math.max(...games.map((g) => g.recent.length))).toBe(RECENT_LIMIT);
    },
  );

  describe('предыдущие задачи (008)', () => {
    const noRng = () => {
      throw new Error('новое уравнение не нужно');
    };
    const view = ({ task, number, revealed }: EquationGame) => ({ task, number, revealed });
    /** count задач подряд: у каждой показан ответ, у последней — скрыт. */
    const solve = (count: number, seed = 7) => {
      const rng = mulberry32(seed);
      const games = [newEquationGame(ALL, rng)];
      while (games.length < count) games.push(nextEquation(toggleAnswer(games[games.length - 1]!), ALL, rng));
      return { rng, games, last: games[count - 1]! };
    };

    it('на первой задаче возвращаться некуда', () => {
      const g = newEquationGame(ALL, mulberry32(1));
      expect(g.past).toEqual([]);
      expect(previousEquation(g)).toBe(g);
    });

    it('назад — прежняя задача с ответом, вперёд — та, с которой ушли (FR-003, FR-004)', () => {
      const { games, last } = solve(3);
      const back = previousEquation(last);
      expect(view(back)).toEqual({ ...view(games[1]!), revealed: true });
      const forward = nextEquation(back, ALL, noRng);
      expect(view(forward)).toEqual(view(last));
      expect(forward).toEqual(last);
    });

    it('не больше трёх назад от последней, потом по тем же задачам вперёд (FR-001)', () => {
      const { games, last } = solve(10);
      let g = last;
      const numbers = [];
      for (let i = 0; i < 5; i++) {
        g = previousEquation(g);
        numbers.push(g.number);
      }
      expect(numbers).toEqual([9, 8, 7, 7, 7]);
      expect(g.past).toEqual([]);
      for (const i of [7, 8, 9]) {
        g = nextEquation(g, ALL, noRng);
        expect(g.task).toBe(games[i]!.task);
      }
      expect(g).toEqual(last);
    });

    it('скрытый после возврата ответ остаётся скрытым', () => {
      const { last } = solve(3);
      const hidden = toggleAnswer(previousEquation(last));
      expect(hidden.revealed).toBe(false);
      expect(previousEquation(nextEquation(hidden, ALL, noRng))).toEqual(hidden);
    });

    it('после последней — новая задача: номер, чередование и повторы как раньше', () => {
      const { rng, last } = solve(5);
      const returned = nextEquation(nextEquation(previousEquation(previousEquation(last)), ALL, noRng), ALL, noRng);
      const fresh = nextEquation(returned, ALL, rng);
      expect(fresh).toMatchObject({ number: 6, revealed: false, future: [] });
      expect(fresh.task.type).not.toBe(last.task.type);
      expect(last.recent).not.toContain(key(fresh));
      expect(fresh.past.map((p) => p.number)).toEqual([3, 4, 5]);
    });
  });

  describe('время и счёт (015 FR-004, FR-005)', () => {
    it('время идёт, пока ответ не показан; после — стоит, даже если ответ скрыли', () => {
      const g = addThinking(addThinking(newEquationGame(ALL, mulberry32(1)), 250), 250);
      expect(g).toMatchObject({ elapsedMs: 500, counted: false });
      const shown = toggleAnswer(g);
      expect(shown.counted).toBe(true);
      expect(addThinking(shown, 250)).toBe(shown);
      const hidden = toggleAnswer(shown);
      expect(addThinking(hidden, 250)).toBe(hidden);
    });

    it('у следующей задачи время с нуля, у предыдущей — своё', () => {
      const rng = mulberry32(1);
      const first = toggleAnswer(addThinking(newEquationGame(ALL, rng), 700));
      const second = addThinking(nextEquation(first, ALL, rng), 300);
      expect(second).toMatchObject({ elapsedMs: 300, counted: false });
      const back = previousEquation(second);
      expect(back).toMatchObject({ elapsedMs: 700, counted: true });
      expect(nextEquation(back, ALL, rng).elapsedMs).toBe(300);
    });
  });

  describe('серия (015 US3)', () => {
    const SERIES = { ...ALL, equationSeries: true };

    it('без серии последней задачи нет', () => {
      const games = play(ALL, SERIES_LENGTH + 2);
      expect(games.every((g) => g.total === null && !isLast(g))).toBe(true);
    });

    it('десять задач, последняя отмечена; вернуться можно к любой', () => {
      const games = play(SERIES, SERIES_LENGTH);
      const last = games[SERIES_LENGTH - 1]!;
      expect(last).toMatchObject({ number: 10, total: 10 });
      expect(games.map(isLast)).toEqual([...Array(9).fill(false), true]);
      let g = last;
      while (g.past.length > 0) g = previousEquation(g);
      expect(g.number).toBe(1);
      expect(isLast(g)).toBe(false);
    });

    it('итог — все задачи серии по порядку, где бы игрок ни был', () => {
      const games = play(SERIES, SERIES_LENGTH);
      const last = toggleAnswer(games[SERIES_LENGTH - 1]!);
      const numbers = Array.from({ length: 10 }, (_, i) => i + 1);
      expect(seriesViews(last).map((v) => v.number)).toEqual(numbers);
      expect(seriesViews(previousEquation(previousEquation(last))).map((v) => v.number)).toEqual(numbers);
      expect(seriesViews(last).map((v) => v.task)).toEqual(games.map((g) => g.task));
    });
  });

  it('выбор заканчивается при любой случайности', () => {
    const stuck = () => 0;
    const g = newEquationGame(ALL, stuck);
    expect(nextEquation(g, { ...ALL, equationTypes: ['linear'] }, stuck).number).toBe(2);
  });
});
