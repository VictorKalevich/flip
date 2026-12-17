import { describe, expect, it } from 'vitest';
import { mulberry32 } from './rng';
import { formatDigits, isFilledRight, parseDigits } from './sudokuGrid';
import { shuffleSudoku } from './sudokuShuffle';
import { countSolutions } from './sudokuSolver';

const givens = parseDigits('530070000600195000098000060800060003400803001700020006060000280000419005000080079')!;
const solution = parseDigits('534678912672195348198342567859761423426853791713924856961537284287419635345286179')!;
const count = (digits: readonly number[]) => digits.filter((d) => d > 0).length;

describe('shuffleSudoku (010 FR-004)', () => {
  it('верное поле остаётся верным, решение — единственным, цифр столько же', () => {
    const rng = mulberry32(5);
    for (let i = 0; i < 50; i++) {
      expect(isFilledRight(shuffleSudoku(solution, rng))).toBe(true);
      const puzzle = shuffleSudoku(givens, rng);
      expect(count(puzzle)).toBe(count(givens));
      expect(countSolutions(puzzle)).toBe(1);
    }
  });

  it('1000 раз подряд — ни одного повтора (SC-003)', () => {
    const rng = mulberry32(6);
    const seen = new Set(Array.from({ length: 1000 }, () => formatDigits(shuffleSudoku(givens, rng))));
    expect(seen.size).toBe(1000);
    expect(seen.has(formatDigits(givens))).toBe(false);
  });
});
