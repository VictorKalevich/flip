import { describe, expect, it } from 'vitest';
import { mulberry32, shuffle } from './rng';
import { CELLS, type Digits, formatDigits, parseDigits } from './sudokuGrid';
import { type LogicState, TECHNIQUES, type TechniqueId, type Tier, easiestCell, openings, solveByLogic } from './sudokuLogic';
import { ALL_DIGITS, countSolutions, digitBit, solveDigits } from './sudokuSolver';

const digits = (text: string) => parseDigits(text)!;
const PUZZLE = digits('530070000600195000098000060800060003400803001700020006060000280000419005000080079');
const SOLUTION = digits('534678912672195348198342567859761423426853791713924856961537284287419635345286179');
/** «Самое трудное судоку» Арто Инкалы, 2012: без перебора не решается. */
const INKALA = digits('800000000003600000070090200050007000000045700000100030001000068008500010090000400');

const mask = (...values: number[]) => values.reduce((m, d) => m | digitBit(d), 0);
/** Пустое поле, где возможно всё, кроме заданного: cells — варианты клеток, only — единственные места цифры в группе. */
function position(cells: Record<number, number[]>, only: Array<{ digit: number; within: number[]; at: number[] }> = []): LogicState {
  const options = CELLS.map((cell) => (cells[cell] ? mask(...cells[cell]) : ALL_DIGITS));
  for (const { digit, within, at } of only) for (const c of within) if (!at.includes(c)) options[c]! &= ~digitBit(digit);
  return { values: CELLS.map(() => 0), options, left: 81, placed: null };
}
const row = (n: number) => CELLS.slice(n * 9, n * 9 + 9);
const BOX0 = [0, 1, 2, 9, 10, 11, 18, 19, 20];

/** Применяет приём и возвращает исключённые варианты: «клетка: цифры». */
function removed(id: TechniqueId, state: LogicState): { size: number; gone: Record<number, string> } {
  const before = [...state.options];
  const size = TECHNIQUES.find((t) => t.id === id)!.apply(state);
  const gone: Record<number, string> = {};
  for (const cell of CELLS) {
    const diff = before[cell]! & ~state.options[cell]!;
    if (diff) gone[cell] = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => diff & digitBit(d)).join('');
  }
  return { size, gone };
}
const each = (cells: number[], what: string) => Object.fromEntries(cells.map((c) => [c, what]));

describe('приёмы (009 research R2)', () => {
  it('на поле без зацепок не срабатывает ни один', () => {
    for (const { id } of TECHNIQUES) expect(removed(id, position({})), id).toEqual({ size: 0, gone: {} });
  });

  it('единственное место цифры в квадрате', () => {
    const state = position({}, [{ digit: 4, within: BOX0, at: [10] }]);
    expect(removed('hiddenSingle', state).size).toBe(1);
    expect(state.values[10]).toBe(4);
    expect(state.placed).toBe(10);
    expect(state.left).toBe(80);
    expect(state.options[10]).toBe(0);
    expect(state.options[17]! & digitBit(4)).toBe(0);
    expect(state.options[80]).toBe(ALL_DIGITS);
  });

  it('единственный вариант в клетке', () => {
    const state = position({ 40: [5] });
    expect(removed('nakedSingle', state).size).toBe(1);
    expect(state.values[40]).toBe(5);
  });

  it('«запертая» цифра: в квадрате — только в строке, в строке — только в квадрате', () => {
    const pointing = position({}, [{ digit: 1, within: BOX0, at: [0, 1, 2] }]);
    expect(removed('locked', pointing).gone).toEqual(each([3, 4, 5, 6, 7, 8], '1'));
    const claiming = position({}, [{ digit: 1, within: row(0), at: [0, 1, 2] }]);
    expect(removed('locked', claiming).gone).toEqual(each([9, 10, 11, 18, 19, 20], '1'));
  });

  it('пара, тройка и четвёрка клеток', () => {
    expect(removed('nakedPair', position({ 0: [1, 2], 8: [1, 2] })).gone).toEqual(each([1, 2, 3, 4, 5, 6, 7], '12'));
    expect(removed('nakedTriple', position({ 0: [1, 2], 4: [2, 3], 8: [1, 3] })).gone).toEqual(each([1, 2, 3, 5, 6, 7], '123'));
    expect(removed('nakedQuad', position({ 0: [1, 2], 3: [2, 3], 6: [3, 4], 8: [1, 4] })).gone).toEqual(
      each([1, 2, 4, 5, 7], '1234'),
    );
  });

  it('скрытая пара и тройка цифр', () => {
    const pair = position({}, [1, 2].map((digit) => ({ digit, within: row(0), at: [0, 8] })));
    expect(removed('hiddenPair', pair).gone).toEqual(each([0, 8], '3456789'));
    const triple = position({}, [
      { digit: 1, within: row(0), at: [0, 4] },
      { digit: 2, within: row(0), at: [4, 8] },
      { digit: 3, within: row(0), at: [0, 8] },
    ]);
    expect(removed('hiddenTriple', triple).gone).toEqual(each([0, 4, 8], '456789'));
  });

  it('X-Wing и «рыба-меч»', () => {
    const xWing = position({}, [0, 5].map((n) => ({ digit: 1, within: row(n), at: [n * 9, n * 9 + 4] })));
    expect(removed('xWing', xWing).gone).toEqual(each([9, 13, 18, 22, 27, 31, 36, 40, 54, 58, 63, 67, 72, 76], '1'));
    const sword = position({}, [
      { digit: 1, within: row(0), at: [0, 4] },
      { digit: 1, within: row(3), at: [31, 35] },
      { digit: 1, within: row(6), at: [54, 62] },
    ]);
    const others = [1, 2, 4, 5, 7, 8].flatMap((n) => [n * 9, n * 9 + 4, n * 9 + 8]);
    expect(removed('swordfish', sword).gone).toEqual(each(others, '1'));
  });

  it('турбо-рыба: две сильные связи одной цифры', () => {
    const state = position({}, [
      { digit: 1, within: row(0), at: [1, 7] },
      { digit: 1, within: row(5), at: [46, 53] },
    ]);
    expect(removed('turbot', state).gone).toEqual(each([17, 26, 34, 43], '1'));
  });

  it('XY-Wing и XYZ-Wing', () => {
    expect(removed('wing', position({ 0: [1, 2], 8: [1, 3], 72: [2, 3] })).gone).toEqual(each([80], '3'));
    expect(removed('wing', position({ 0: [1, 2, 3], 10: [1, 3], 8: [2, 3] })).gone).toEqual(each([1, 2], '3'));
  });

  it('цепочка: один из концов верен — длина 8 кандидатов', () => {
    const state = position({ 0: [1, 2], 8: [2, 3], 80: [3, 4], 73: [4, 1] });
    expect(removed('chain', state)).toEqual({ size: 8, gone: each([1, 10, 19, 54, 63, 72], '1') });
  });
});

describe('рассуждения от противного (010 research R1)', () => {
  it('вариант, который ведёт к противоречию, вычёркивается', () => {
    // 1 в клетке 0 → 2 в клетке 8 → в клетке 80 не остаётся ничего.
    const state = position({ 0: [1, 2], 8: [1, 2], 72: [1, 3], 80: [2, 3] });
    expect(removed('refutation', state)).toEqual({ size: 1, gone: { 0: '1' } });
  });

  it('Инкала: одного предположения мало, вложенных — достаточно', () => {
    expect(solveByLogic(INKALA, 5)).toMatchObject({ solved: false, patterns: 0 });
    const nested = solveByLogic(INKALA, 6);
    expect(nested).toMatchObject({ solved: true, digits: solveDigits(INKALA)! });
    expect(nested.patterns).toBeGreaterThan(0);
  });

  it('подсказка находит клетку и там, где цепочки бессильны', () => {
    expect(easiestCell(INKALA)).not.toBeNull();
  });
});

describe('solveByLogic', () => {
  const tiers: Tier[] = [1, 2, 3, 4];

  it('простое судоку решается, условие не меняется', () => {
    const before = formatDigits(PUZZLE);
    const result = solveByLogic(PUZZLE, 2);
    expect(result.solved).toBe(true);
    expect(result.digits).toEqual(SOLUTION);
    expect(formatDigits(PUZZLE)).toBe(before);
  });

  it('задача для перебора остаётся нерешённой, но найденное верно', () => {
    const solution = solveDigits(INKALA)!;
    const result = solveByLogic(INKALA, 4);
    expect(result.solved).toBe(false);
    for (const cell of CELLS) if (result.digits[cell]) expect(result.digits[cell]).toBe(solution[cell]);
  });

  it('150 случайных судоку: логика не противоречит решению, старшая ступень не слабее', () => {
    const rng = mulberry32(21);
    const solvedBy = [0, 0, 0, 0];
    for (let i = 0; i < 150; i++) {
      const solution = solveDigits(CELLS.map(() => 0), rng)!;
      const puzzle = [...solution];
      for (const cell of shuffle(CELLS, rng)) {
        puzzle[cell] = 0;
        if (countSolutions(puzzle) > 1) puzzle[cell] = solution[cell]!;
      }
      let before = false;
      for (const tier of tiers) {
        const { solved, digits: found, patterns, longestChain } = solveByLogic(puzzle, tier);
        expect(found.every((d, c) => d === 0 || d === solution[c])).toBe(true);
        if (before) expect({ solved, patterns }).toEqual({ solved: true, patterns: 0 });
        expect(longestChain > 0).toBe(tier === 4 && patterns > 0);
        if (solved && !before) solvedBy[tier - 1]!++;
        before = solved;
      }
    }
    for (const count of solvedBy) expect(count).toBeGreaterThan(0);
  });
});

describe('доступные ходы и клетка для подсказки', () => {
  const without = (...cells: number[]): Digits => SOLUTION.map((d, c) => (cells.includes(c) ? 0 : d));

  it('openings — клетки с единственным местом для цифры', () => {
    expect(openings(SOLUTION)).toBe(0);
    expect(openings(without(0, 40, 80))).toBe(3);
    expect(openings(CELLS.map(() => 0))).toBe(0);
  });

  it('easiestCell — клетка, которую логика открывает первой', () => {
    expect(easiestCell(without(57))).toBe(57);
    expect(easiestCell(SOLUTION)).toBeNull();
    const cell = easiestCell(PUZZLE)!;
    expect(PUZZLE[cell]).toBe(0);
  });
});
