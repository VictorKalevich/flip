import { describe, expect, it } from 'vitest';
import { mulberry32 } from './rng';
import { generateSudoku, runSearch, searchSudoku } from './sudokuGenerator';
import { type Digits, formatDigits, isFilledRight, parseDigits } from './sudokuGrid';
import { IMPOSSIBLE } from './sudokuImpossible';
import { solveByLogic } from './sudokuLogic';
import { countSolutions } from './sudokuSolver';

// «Безумие» и «Невозможное» — specs/010-sudoku-beyond. Отдельно от остальных уровней: подбор «Безумия» долгий.

describe('«Безумие» (010 FR-002)', () => {
  const rng = mulberry32(500);
  const puzzles = Array.from({ length: 20 }, () => generateSudoku('insane', rng));

  it('одно решение, условие — его часть', () => {
    for (const { level, givens, solution } of puzzles) {
      expect(level).toBe('insane');
      expect(isFilledRight(solution)).toBe(true);
      expect(givens.every((d, c) => d === 0 || d === solution[c])).toBe(true);
      expect(countSolutions(givens)).toBe(1);
    }
  });

  it('цепочек не хватает; рассуждений от противного хватает, их не меньше трёх', () => {
    for (const { givens, solution } of puzzles) {
      expect(solveByLogic(givens, 4).solved).toBe(false);
      const result = solveByLogic(givens, 5);
      expect(result).toMatchObject({ solved: true, digits: solution });
      expect(result.patterns).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('«Невозможное» (010 FR-003)', () => {
  const hard = (givens: Digits) => {
    expect(countSolutions(givens)).toBe(1);
    expect(solveByLogic(givens, 5).solved).toBe(false);
    expect(solveByLogic(givens, 6).solved).toBe(true);
  };

  it('весь набор: одно решение, предположений без вложенных не хватает', () => {
    expect(new Set(IMPOSSIBLE).size).toBe(IMPOSSIBLE.length);
    for (const text of IMPOSSIBLE) hard(parseDigits(text)!);
  });

  it('перемешанные судоку — того же уровня', () => {
    const rng = mulberry32(600);
    for (let i = 0; i < 20; i++) {
      const { level, givens, solution } = generateSudoku('impossible', rng);
      expect(level).toBe('impossible');
      expect(isFilledRight(solution)).toBe(true);
      hard(givens);
    }
  });

  it('1000 новых игр подряд — поля не повторяются (SC-003)', () => {
    const rng = mulberry32(700);
    const seen = new Set(Array.from({ length: 1000 }, () => formatDigits(generateSudoku('impossible', rng).givens)));
    expect(seen.size).toBe(1000);
  });
});

describe('подбор по частям (010 FR-005)', () => {
  it('прерывается и продолжается с того же места', () => {
    const search = searchSudoku('extreme', mulberry32(500));
    let pauses = 0;
    let puzzle = null;
    while (!puzzle) {
      puzzle = runSearch(search, () => false);
      if (!puzzle) pauses++;
    }
    expect(pauses).toBeGreaterThan(0);
    expect(puzzle).toEqual(generateSudoku('extreme', mulberry32(500)));
  });

  it('«Невозможное» готово сразу', () => {
    expect(runSearch(searchSudoku('impossible', mulberry32(1)), () => false)).not.toBeNull();
  });

  it('заканчивается при любой случайности: по пределу попыток отдаёт верное судоку', () => {
    const { givens, solution } = generateSudoku('insane', () => 0.5, 20);
    expect(isFilledRight(solution)).toBe(true);
    expect(countSolutions(givens)).toBe(1);
  });
});
