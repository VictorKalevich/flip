import { type Rng, pick, shuffle } from './rng';
import { CELLS, type Digits, PEERS, parseDigits } from './sudokuGrid';
import { IMPOSSIBLE } from './sudokuImpossible';
import { type Tier, openings, solveByLogic } from './sudokuLogic';
import { shuffleSudoku } from './sudokuShuffle';
import { countSolutions, solveDigits } from './sudokuSolver';

// Создание судоку по уровням — specs/009-sudoku/research.md, R2 и R4; «Безумие» и «Невозможное» —
// specs/010-sudoku-beyond/research.md.

export const SUDOKU_LEVELS = ['easy', 'medium', 'hard', 'extreme', 'insane', 'impossible'] as const;
export type SudokuLevel = (typeof SUDOKU_LEVELS)[number];

export interface SudokuPuzzle {
  level: SudokuLevel;
  givens: Digits;
  solution: Digits;
}

interface LevelRule {
  tier: Tier;
  /** Цифры условия стоят симметрично относительно центра. */
  symmetric: boolean;
  /** Меньше цифр в условии не оставлять; 0 — убирать, пока решение одно. */
  minGivens: number;
  /** Сколько клеток можно заполнить сразу — не меньше. */
  minOpenings: number;
  /** Сколько раз нужны приёмы самой ступени — не меньше. */
  minPatterns: number;
  /** Самая длинная цепочка, в кандидатах, — не меньше. */
  minChain: number;
}

const RULES: Record<Exclude<SudokuLevel, 'impossible'>, LevelRule> = {
  easy: { tier: 1, symmetric: true, minGivens: 40, minOpenings: 10, minPatterns: 0, minChain: 0 },
  medium: { tier: 2, symmetric: true, minGivens: 30, minOpenings: 0, minPatterns: 1, minChain: 0 },
  hard: { tier: 3, symmetric: true, minGivens: 0, minOpenings: 0, minPatterns: 2, minChain: 0 },
  extreme: { tier: 4, symmetric: true, minGivens: 0, minOpenings: 0, minPatterns: 5, minChain: 8 },
  // Симметричные судоку такой трудности вдвое реже.
  insane: { tier: 5, symmetric: false, minGivens: 0, minOpenings: 0, minPatterns: 3, minChain: 0 },
};

/** На «Безумии» подходит примерно каждая 200-я попытка; предел нужен, чтобы создание заканчивалось при любом Rng. */
const MAX_ATTEMPTS = 10_000;

const EMPTY: Digits = CELLS.map(() => 0);

/** В пустой клетке возможна только одна цифра: решение без неё точно одно, перебор не нужен. */
const isForced = (digits: Digits, cell: number): boolean => new Set(PEERS[cell]!.map((p) => digits[p]).filter(Boolean)).size === 8;

/** Убирает цифры — по одной или симметричными парами, — пока решение одно. */
function removeGivens(solution: Digits, { symmetric, minGivens }: LevelRule, rng: Rng): Digits {
  const givens = [...solution];
  let left = givens.length;
  for (const cell of shuffle(symmetric ? CELLS.slice(0, 41) : CELLS, rng)) {
    const twin = symmetric ? 80 - cell : cell;
    const count = cell === twin ? 1 : 2;
    if (left - count < minGivens) continue;
    givens[cell] = 0;
    givens[twin] = 0;
    if ((isForced(givens, cell) && isForced(givens, twin)) || countSolutions(givens) === 1) {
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
  // Приём старшей ступени берётся, только когда младшие бессильны: patterns > 0 — без него не решить.
  const { solved, patterns, longestChain } = solveByLogic(givens, rule.tier);
  return solved && patterns >= rule.minPatterns && longestChain >= rule.minChain;
}

export type SudokuSearch = Generator<void, SudokuPuzzle>;

/** Подбор судоку с остановкой после каждой неудачной попытки: долгий подбор не должен останавливать экран (010 FR-005). */
export function* searchSudoku(level: SudokuLevel, rng: Rng, maxAttempts = MAX_ATTEMPTS): SudokuSearch {
  if (level === 'impossible') {
    const givens = shuffleSudoku(parseDigits(pick(IMPOSSIBLE, rng))!, rng);
    return { level, givens, solution: solveDigits(givens)! };
  }
  const rule = RULES[level];
  for (let attempt = 1; ; attempt++) {
    const solution = solveDigits(EMPTY, rng)!;
    const givens = removeGivens(solution, rule, rng);
    if (attempt >= maxAttempts || fits(givens, rule)) return { level, givens, solution };
    yield;
  }
}

/** Ведёт подбор, пока keepGoing; null — судоку ещё не найдено, подбор можно продолжить. */
export function runSearch(search: SudokuSearch, keepGoing: () => boolean): SudokuPuzzle | null {
  let step = search.next();
  while (!step.done && keepGoing()) step = search.next();
  return step.done ? step.value : null;
}

/** Подбор без остановок. */
export const generateSudoku = (level: SudokuLevel, rng: Rng, maxAttempts?: number): SudokuPuzzle =>
  runSearch(searchSudoku(level, rng, maxAttempts), () => true)!;
