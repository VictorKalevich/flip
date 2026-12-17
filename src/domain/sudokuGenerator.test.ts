import { describe, expect, it } from 'vitest';
import { mulberry32 } from './rng';
import { SUDOKU_LEVELS, type SudokuLevel, generateSudoku } from './sudokuGenerator';
import { CELLS, formatDigits, isFilledRight } from './sudokuGrid';
import { type Tier, openings, solveByLogic } from './sudokuLogic';
import { countSolutions } from './sudokuSolver';

const COUNT = 100;
const clues = (digits: readonly number[]) => digits.filter((d) => d > 0).length;

describe('SUDOKU_LEVELS', () => {
  it('шесть уровней по возрастанию (010 FR-001)', () => {
    expect(SUDOKU_LEVELS).toEqual(['easy', 'medium', 'hard', 'extreme', 'insane', 'impossible']);
  });
});

describe.each<[SudokuLevel, Tier]>([
  ['easy', 1],
  ['medium', 2],
  ['hard', 3],
  ['extreme', 4],
])('%s (009 SC-001, research R2)', (level, tier) => {
  const rng = mulberry32(tier * 1000);
  const started = performance.now();
  const puzzles = Array.from({ length: COUNT }, () => generateSudoku(level, rng));
  const averageMs = (performance.now() - started) / COUNT;

  it('одно решение, условие — его часть', () => {
    for (const { givens, solution } of puzzles) {
      expect(isFilledRight(solution)).toBe(true);
      expect(givens.every((d, c) => d === 0 || d === solution[c])).toBe(true);
      expect(countSolutions(givens)).toBe(1);
    }
  });

  it('решается логикой своей ступени и не решается младшей', () => {
    for (const { givens, solution } of puzzles) {
      expect(solveByLogic(givens, tier)).toMatchObject({ solved: true, digits: solution });
      if (tier > 1) expect(solveByLogic(givens, (tier - 1) as Tier).solved).toBe(false);
    }
  });

  it('цифры условия стоят симметрично (FR-003)', () => {
    for (const { givens } of puzzles) expect(CELLS.every((c) => givens[c]! > 0 === givens[80 - c]! > 0)).toBe(true);
  });

  it('судоку не повторяются, уровень записан', () => {
    expect(new Set(puzzles.map((p) => formatDigits(p.givens))).size).toBe(COUNT);
    expect(puzzles.every((p) => p.level === level)).toBe(true);
  });

  it('создаётся с большим запасом до секунды (SC-002)', () => {
    expect(averageMs).toBeLessThan(250);
  });
});

describe('условия отбора уровней (research R2)', () => {
  const make = (level: SudokuLevel) => {
    const rng = mulberry32(77);
    return Array.from({ length: 30 }, () => generateSudoku(level, rng).givens);
  };

  it('«Лёгкий»: 40–41 цифра и не меньше 10 доступных клеток', () => {
    for (const givens of make('easy')) {
      expect([40, 41]).toContain(clues(givens));
      expect(openings(givens)).toBeGreaterThanOrEqual(10);
    }
  });

  it('«Средний»: 30–31 цифра и хотя бы одно сопоставление клеток', () => {
    for (const givens of make('medium')) {
      expect([30, 31]).toContain(clues(givens));
      expect(solveByLogic(givens, 2).patterns).toBeGreaterThanOrEqual(1);
    }
  });

  it('«Сложный»: не меньше двух приёмов на 3–6 клетках', () => {
    for (const givens of make('hard')) expect(solveByLogic(givens, 3).patterns).toBeGreaterThanOrEqual(2);
  });

  it('«Экстрим»: не меньше 5 цепочек, хотя бы одна — от 8 кандидатов', () => {
    for (const givens of make('extreme')) {
      const { patterns, longestChain } = solveByLogic(givens, 4);
      expect(patterns).toBeGreaterThanOrEqual(5);
      expect(longestChain).toBeGreaterThanOrEqual(8);
    }
  });
});

describe('при любом источнике случайности', () => {
  it.each([0, 0.5, 0.999])('постоянное %d — создание заканчивается верным судоку', (value) => {
    for (const level of SUDOKU_LEVELS) {
      const { givens, solution } = generateSudoku(level, () => value, 20);
      expect(isFilledRight(solution)).toBe(true);
      expect(countSolutions(givens)).toBe(1);
    }
  });
});
