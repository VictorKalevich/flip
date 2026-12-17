import type { Rng } from './rng';
import { CELLS, type Digits, boxOf, colOf, rowOf } from './sudokuGrid';

// Перебор для создания судоку: сколько решений и какое. Множество цифр — биты `1 << (цифра − 1)`.

export const ALL_DIGITS = 0x1ff;
export const digitBit = (digit: number): number => 1 << (digit - 1);
/** Цифра младшего бита. */
export const lowestDigit = (mask: number): number => 32 - Math.clz32(mask & -mask);

const BIT_COUNT = Array.from({ length: ALL_DIGITS + 1 }, (_, mask) => {
  let count = 0;
  for (let m = mask; m; m &= m - 1) count++;
  return count;
});
export const bitCount = (mask: number): number => BIT_COUNT[mask]!;

const ROW = CELLS.map(rowOf);
const COL = CELLS.map(colOf);
const BOX = CELLS.map(boxOf);

/** Обходит решения, пока visit не вернёт true; с rng цифры пробуются в случайном порядке. */
function search(digits: Digits, visit: (solution: number[]) => boolean, rng?: Rng): void {
  const grid = [...digits];
  const rows = new Array<number>(9).fill(0);
  const cols = new Array<number>(9).fill(0);
  const boxes = new Array<number>(9).fill(0);
  const empty: number[] = [];

  const used = (cell: number) => rows[ROW[cell]!]! | cols[COL[cell]!]! | boxes[BOX[cell]!]!;
  const toggle = (cell: number, bit: number) => {
    rows[ROW[cell]!]! ^= bit;
    cols[COL[cell]!]! ^= bit;
    boxes[BOX[cell]!]! ^= bit;
  };

  for (const cell of CELLS) {
    const digit = grid[cell]!;
    if (digit === 0) {
      empty.push(cell);
      continue;
    }
    if (used(cell) & digitBit(digit)) return;
    toggle(cell, digitBit(digit));
  }

  const step = (left: number): boolean => {
    if (left === 0) return visit(grid);
    let at = 0;
    let options = 0;
    let fewest = 10;
    for (let i = 0; i < left && fewest > 1; i++) {
      const free = ALL_DIGITS & ~used(empty[i]!);
      if (bitCount(free) < fewest) {
        fewest = bitCount(free);
        options = free;
        at = i;
      }
    }
    const cell = empty[at]!;
    empty[at] = empty[left - 1]!;
    empty[left - 1] = cell;
    let stop = false;
    while (options && !stop) {
      let rest = options;
      if (rng) for (let skip = Math.floor(rng() * bitCount(options)); skip > 0; skip--) rest &= rest - 1;
      const bit = rest & -rest;
      options ^= bit;
      grid[cell] = lowestDigit(bit);
      toggle(cell, bit);
      stop = step(left - 1);
      toggle(cell, bit);
    }
    grid[cell] = 0;
    empty[left - 1] = empty[at]!;
    empty[at] = cell;
    return stop;
  };
  step(empty.length);
}

/** Число решений, но не больше limit: для проверки «ровно одно» хватает двух. */
export function countSolutions(digits: Digits, limit = 2): number {
  let count = 0;
  search(digits, () => ++count >= limit);
  return count;
}

/** Первое найденное решение; с rng — случайное. */
export function solveDigits(digits: Digits, rng?: Rng): Digits | null {
  let found: Digits | null = null;
  search(
    digits,
    (solution) => {
      found = [...solution];
      return true;
    },
    rng,
  );
  return found;
}
