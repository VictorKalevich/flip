import { type Rng, shuffle } from './rng';
import { CELLS, type Digits } from './sudokuGrid';
import { type Tier, openings, solveByLogic } from './sudokuLogic';
import { countSolutions, solveDigits } from './sudokuSolver';

// Создание судоку по уровням — specs/009-sudoku/research.md, R2 и R4.

export const SUDOKU_LEVELS = ['easy', 'medium', 'hard', 'extreme'] as const;
export type SudokuLevel = (typeof SUDOKU_LEVELS)[number];

export interface SudokuPuzzle {
  level: SudokuLevel;
  givens: Digits;
  solution: Digits;
}

interface LevelRule {
  tier: Tier;
  /** Меньше цифр в условии не оставлять; 0 — убирать, пока решение одно. */
  minGivens: number;
  /** Сколько клеток можно заполнить сразу — не меньше. */
  minOpenings: number;
  /** Сколько раз нужны приёмы самой ступени — не меньше. */
  minPatterns: number;
  /** Самая длинная цепочка, в кандидатах, — не меньше. */
  minChain: number;
}

const RULES: Record<SudokuLevel, LevelRule> = {
  easy: { tier: 1, minGivens: 40, minOpenings: 10, minPatterns: 0, minChain: 0 },
  medium: { tier: 2, minGivens: 30, minOpenings: 0, minPatterns: 1, minChain: 0 },
  hard: { tier: 3, minGivens: 0, minOpenings: 0, minPatterns: 2, minChain: 0 },
  extreme: { tier: 4, minGivens: 0, minOpenings: 0, minPatterns: 5, minChain: 8 },
};

/** Подходит примерно каждая 20–30-я попытка; предел нужен, чтобы создание заканчивалось при любом Rng. */
const MAX_ATTEMPTS = 1000;

const EMPTY: Digits = CELLS.map(() => 0);

/** Убирает цифры парами, симметричными относительно центра, пока решение одно. */
function removeGivens(solution: Digits, minGivens: number, rng: Rng): Digits {
  const givens = [...solution];
  let left = givens.length;
  for (const cell of shuffle(CELLS.slice(0, 41), rng)) {
    const twin = 80 - cell;
    const count = cell === twin ? 1 : 2;
    if (left - count < minGivens) continue;
    givens[cell] = 0;
    givens[twin] = 0;
    if (countSolutions(givens) === 1) {
      left -= count;
    } else {
      givens[cell] = solution[cell]!;
      givens[twin] = solution[twin]!;
    }
  }
  return givens;
}

function fits(givens: Digits, rule: LevelRule): boolean {
  if (openings(givens) < rule.minOpenings) return false;
  if (rule.tier > 1 && solveByLogic(givens, (rule.tier - 1) as Tier).solved) return false;
  const { solved, patterns, longestChain } = solveByLogic(givens, rule.tier);
  return solved && patterns >= rule.minPatterns && longestChain >= rule.minChain;
}

export function generateSudoku(level: SudokuLevel, rng: Rng): SudokuPuzzle {
  const rule = RULES[level];
  let puzzle: SudokuPuzzle;
  let attempts = 0;
  do {
    const solution = solveDigits(EMPTY, rng)!;
    puzzle = { level, givens: removeGivens(solution, rule.minGivens, rng), solution };
  } while (!fits(puzzle.givens, rule) && ++attempts < MAX_ATTEMPTS);
  return puzzle;
}
