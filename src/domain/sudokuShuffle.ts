import { type Rng, shuffle } from './rng';
import { CELLS, type Digits, colOf, rowOf } from './sudokuGrid';

/** Строки (или столбцы) в новом порядке: меняются местами тройки и строки внутри троек. */
const shuffledLines = (rng: Rng): number[] =>
  shuffle([0, 1, 2], rng).flatMap((band) => shuffle([0, 1, 2], rng).map((line) => band * 3 + line));

/**
 * То же судоку в другом виде: переставлены строки, столбцы и цифры, поле повёрнуто или нет. Единственность решения и
 * нужные приёмы не меняются, а вариантов — больше триллиона.
 */
export function shuffleSudoku(digits: Digits, rng: Rng): Digits {
  const rows = shuffledLines(rng);
  const cols = shuffledLines(rng);
  const names = [0, ...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng)];
  const turned = rng() < 0.5;
  return CELLS.map((cell) => {
    const row = rows[rowOf(cell)]!;
    const col = cols[colOf(cell)]!;
    return names[digits[turned ? col * 9 + row : row * 9 + col]!]!;
  });
}
