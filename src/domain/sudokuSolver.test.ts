import { describe, expect, it } from 'vitest';
import { mulberry32 } from './rng';
import { BOXES, COLS, PEERS, ROWS, UNITS, formatDigits, isFilledRight, parseDigits, sees } from './sudokuGrid';
import { countSolutions, solveDigits } from './sudokuSolver';

const PUZZLE = '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
const SOLUTION = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';
const EMPTY = '0'.repeat(81);
const digits = (text: string) => parseDigits(text)!;

describe('поле судоку (009 data-model)', () => {
  it('27 строк, столбцов и квадратов по 9 клеток', () => {
    expect(UNITS).toHaveLength(27);
    for (const unit of UNITS) expect(new Set(unit).size).toBe(9);
    expect(ROWS[1]).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17]);
    expect(COLS[1]).toEqual([1, 10, 19, 28, 37, 46, 55, 64, 73]);
    expect(BOXES[4]).toEqual([30, 31, 32, 39, 40, 41, 48, 49, 50]);
  });

  it('у клетки 20 связанных: строка, столбец, квадрат', () => {
    for (const peers of PEERS) expect(new Set(peers).size).toBe(20);
    expect(PEERS[0]).not.toContain(0);
    expect(sees(0, 8)).toBe(true);
    expect(sees(0, 72)).toBe(true);
    expect(sees(0, 20)).toBe(true);
    expect(sees(0, 30)).toBe(false);
    expect(sees(0, 0)).toBe(false);
  });

  it('разбор и запись: пусто — 0 или точка', () => {
    expect(formatDigits(digits(PUZZLE))).toBe(PUZZLE);
    expect(formatDigits(digits(PUZZLE.replaceAll('0', '.')))).toBe(PUZZLE);
    for (const bad of ['', PUZZLE.slice(1), `${PUZZLE}0`, PUZZLE.replace('5', 'x')]) expect(parseDigits(bad)).toBeNull();
  });

  it('верно заполненное поле', () => {
    expect(isFilledRight(digits(SOLUTION))).toBe(true);
    expect(isFilledRight(digits(PUZZLE))).toBe(false);
    expect(isFilledRight(digits(`4${SOLUTION.slice(1)}`))).toBe(false);
  });
});

describe('countSolutions', () => {
  it('одно решение', () => {
    expect(countSolutions(digits(PUZZLE))).toBe(1);
    expect(countSolutions(digits(SOLUTION))).toBe(1);
  });

  it('несколько — счёт останавливается на пределе', () => {
    expect(countSolutions(digits(EMPTY))).toBe(2);
    expect(countSolutions(digits(EMPTY), 5)).toBe(5);
  });

  it('ни одного: повтор в условии или клетка без вариантов', () => {
    expect(countSolutions(digits(`55${PUZZLE.slice(2)}`))).toBe(0);
    expect(countSolutions(digits(`123456780${'000000009'}${'0'.repeat(63)}`))).toBe(0);
  });
});

describe('solveDigits', () => {
  it('находит решение, условие не меняет', () => {
    const puzzle = digits(PUZZLE);
    expect(formatDigits(solveDigits(puzzle)!)).toBe(SOLUTION);
    expect(formatDigits(puzzle)).toBe(PUZZLE);
    expect(solveDigits(digits(`55${PUZZLE.slice(2)}`))).toBeNull();
  });

  it('со случайностью — разные верные поля, то же зерно — то же поле', () => {
    const fill = (seed: number) => solveDigits(digits(EMPTY), mulberry32(seed))!;
    const texts = [1, 2, 3, 4, 5].map((seed) => formatDigits(fill(seed)));
    expect(new Set(texts).size).toBe(5);
    expect(texts.every((t) => isFilledRight(digits(t)))).toBe(true);
    expect(formatDigits(fill(1))).toBe(texts[0]);
  });
});
