import { describe, expect, it } from 'vitest';
import { mulberry32 } from './rng';
import { type SudokuGame, enterDigit, isFinished, newSudokuGame, openHint } from './sudokuGame';
import { type SudokuLevel, runSearch, searchSudoku } from './sudokuGenerator';
import { CELLS, PEERS, parseDigits } from './sudokuGrid';
import { type Hint, findHint } from './sudokuHints';
import { IMPOSSIBLE } from './sudokuImpossible';
import type { TechniqueId } from './sudokuLogic';
import { ALL_DIGITS, bitCount, digitBit, solveDigits } from './sudokuSolver';

const givens = parseDigits('530070000600195000098000060800060003400803001700020006060000280000419005000080079')!;
const solution = parseDigits('534678912672195348198342567859761423426853791713924856961537284287419635345286179')!;
const start = (): SudokuGame => newSudokuGame({ level: 'hard', givens, solution });
/** Всё решено, кроме указанных клеток. */
const almost = (...cells: number[]): SudokuGame => ({ ...start(), values: solution.map((d, c) => (cells.includes(c) ? 0 : d)) });
const found = (level: SudokuLevel, seed: number): SudokuGame =>
  newSudokuGame(runSearch(searchSudoku(level, mulberry32(seed)), () => true)!);

/** Рассуждение проверяется по самому полю: варианты, исключения и постановка не противоречат решению и друг другу. */
function verify(game: SudokuGame, hint: Hint): void {
  expect(hint.kind).toBe('steps');
  expect(hint.digit).toBe(game.solution[hint.cell]);
  let options = CELLS.map((cell) =>
    game.values[cell] ? 0 : PEERS[cell]!.reduce((mask, p) => (game.values[p] ? mask & ~digitBit(game.values[p]!) : mask), ALL_DIGITS),
  );
  hint.steps.forEach((step, i) => {
    expect(step.options).toEqual(options);
    expect(step.place).toBe(i === hint.steps.length - 1);
    expect(step.digits.length).toBeGreaterThan(0);
    if (step.place) {
      const bit = digitBit(hint.digit);
      expect(step.cells).toEqual([hint.cell]);
      expect(step.removed).toEqual([]);
      if (step.technique === 'nakedSingle') expect(options[hint.cell]).toBe(bit);
      else expect(step.area.filter((c) => options[c]! & bit)).toEqual([hint.cell]);
      return;
    }
    expect(step.removed.length).toBeGreaterThan(0);
    for (const [cell, mask] of step.removed) {
      expect(options[cell]! & mask).toBe(mask);
      expect(mask & digitBit(game.solution[cell]!), `${step.technique}: вычеркнута верная цифра`).toBe(0);
    }
    options = options.map((mask, cell) => step.removed.reduce((left, [c, gone]) => (c === cell ? left & ~gone : left), mask));
  });
}

describe('findHint (014 US2)', () => {
  it('одна пустая клетка — единственное место в квадрате', () => {
    const hint = findHint(almost(57), null);
    expect(hint).toMatchObject({ kind: 'steps', cell: 57, digit: solution[57] });
    expect(hint.steps).toHaveLength(1);
    expect(hint.steps[0]).toMatchObject({ technique: 'hiddenSingle', unit: 'box', digits: [solution[57]], cells: [57], place: true });
  });

  it('неверная цифра важнее всего: выбранная, иначе первая', () => {
    const wrong = enterDigit(enterDigit(start(), 59, 1), 2, 1);
    expect(findHint(wrong, null)).toEqual({ kind: 'mistake', cell: 2, digit: 4, steps: [] });
    expect(findHint(wrong, 59)).toMatchObject({ kind: 'mistake', cell: 59, digit: 7 });
    expect(findHint(wrong, 40)).toMatchObject({ kind: 'mistake', cell: 2 });
  });

  it('выбранная пустая клетка: объясняется она или сказано, что объяснения нет', () => {
    const kinds = new Set<string>();
    for (const game of [found('hard', 3), found('insane', 1)]) {
      for (const cell of CELLS.filter((c) => game.values[c] === 0)) {
        const hint = findHint(game, cell);
        expect(hint).toMatchObject({ cell, digit: game.solution[cell] });
        kinds.add(hint.kind);
        if (hint.kind === 'steps') verify(game, hint);
        else expect(hint.steps).toEqual([]);
        expect(hint.steps.length).toBeLessThanOrEqual(6);
      }
    }
    expect([...kinds].sort()).toEqual(['plain', 'steps']);
  });

  it('выбрана клетка с верной цифрой — самая лёгкая из пустых', () => {
    expect(findHint(almost(57), 0).cell).toBe(57);
  });

  it.each<[SudokuLevel, number]>([
    ['easy', 2],
    ['medium', 6],
    ['hard', 8],
    ['extreme', 6],
    ['insane', 2],
  ])('%s: каждый шаг верен до конца игры', (level, count) => {
    const used = new Set<TechniqueId>();
    for (let seed = 1; seed <= count; seed++) {
      let game = found(level, seed);
      while (!isFinished(game)) {
        const hint = findHint(game, null);
        verify(game, hint);
        hint.steps.forEach((step) => used.add(step.technique));
        game = openHint(game, hint.cell);
      }
    }
    expect(used).toContain('hiddenSingle');
    if (level === 'extreme') expect(used).toContain('chain');
    if (level === 'insane') expect(used).toContain('refutation');
  });

  it('«Невозможное»: предположение внутри предположения', () => {
    const puzzle = IMPOSSIBLE.map((text) => parseDigits(text)!)[0]!;
    const game = newSudokuGame({ level: 'impossible', givens: puzzle, solution: solveDigits(puzzle)! });
    const hint = findHint(game, null);
    verify(game, hint);
    expect(hint.steps.map((step) => step.technique)).toContain('nested');
  });

  it('лишних шагов нет: исключение каждого шага нужно одному из следующих', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const { steps } = findHint(found('extreme', seed), null);
      steps.slice(0, -1).forEach((step, i) => {
        const later = steps.slice(i + 1);
        const needed = later.some((next) =>
          step.removed.some(([cell]) => next.cells.includes(cell) || next.area.includes(cell)),
        );
        expect(needed, `${seed}: ${step.technique}`).toBe(true);
      });
    }
  });

  it('у приёмов названы клетки, цифры и группа', () => {
    const seen = new Map<TechniqueId, Hint['steps'][number]>();
    for (let seed = 1; seed <= 20; seed++) {
      let game = found(seed % 2 ? 'hard' : 'extreme', seed);
      while (!isFinished(game)) {
        const hint = findHint(game, null);
        for (const step of hint.steps) seen.set(step.technique, step);
        game = openHint(game, hint.cell);
      }
    }
    expect([...seen.keys()]).toEqual(expect.arrayContaining(['locked', 'nakedPair', 'xWing', 'chain']));
    for (const [id, step] of seen) {
      const sizes: Partial<Record<TechniqueId, number>> = { nakedPair: 2, hiddenPair: 2, nakedTriple: 3, hiddenTriple: 3, nakedQuad: 4 };
      if (sizes[id]) {
        expect(step.digits).toHaveLength(sizes[id]);
        expect(step.cells).toHaveLength(sizes[id]);
        expect(step.unit).not.toBeNull();
      }
      if (id === 'locked') expect([step.unit, step.across]).toContain('box');
      if (id === 'xWing') expect([step.unit, step.across].sort()).toEqual(['col', 'row']);
      if (id === 'chain' || id === 'turbot') {
        expect(step.ends).toHaveLength(2);
        for (const [cell, digit] of step.ends!) {
          expect(step.cells).toContain(cell);
          expect(step.options[cell]! & digitBit(digit)).not.toBe(0);
        }
      } else {
        expect(step.ends).toBeNull();
      }
      for (const cell of step.cells) expect(bitCount(step.options[cell]!)).toBeGreaterThan(0);
    }
  });
});
