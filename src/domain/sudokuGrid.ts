// Поле судоку: клетки 0–80 слева направо, сверху вниз (specs/009-sudoku/data-model.md).

/** 81 цифра, 0 — пусто. */
export type Digits = readonly number[];

const NINE = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;
export const CELLS: readonly number[] = Array.from({ length: 81 }, (_, cell) => cell);

export const rowOf = (cell: number): number => Math.floor(cell / 9);
export const colOf = (cell: number): number => cell % 9;
export const boxOf = (cell: number): number => Math.floor(rowOf(cell) / 3) * 3 + Math.floor(colOf(cell) / 3);

export const ROWS: readonly (readonly number[])[] = NINE.map((row) => CELLS.filter((c) => rowOf(c) === row));
export const COLS: readonly (readonly number[])[] = NINE.map((col) => CELLS.filter((c) => colOf(c) === col));
export const BOXES: readonly (readonly number[])[] = NINE.map((box) => CELLS.filter((c) => boxOf(c) === box));
/** Квадраты — первыми: место в квадрате человек находит легче, чем в строке. */
export const UNITS: readonly (readonly number[])[] = [...BOXES, ...ROWS, ...COLS];

const SEES: readonly (readonly boolean[])[] = CELLS.map((a) =>
  CELLS.map((b) => a !== b && (rowOf(a) === rowOf(b) || colOf(a) === colOf(b) || boxOf(a) === boxOf(b))),
);

/** Клетки в одной строке, столбце или квадрате: одинаковых цифр в них быть не может. */
export const sees = (a: number, b: number): boolean => SEES[a]![b]!;
export const PEERS: readonly (readonly number[])[] = CELLS.map((a) => CELLS.filter((b) => sees(a, b)));

export function parseDigits(text: string): Digits | null {
  return /^[0-9.]{81}$/.test(text) ? Array.from(text, (ch) => (ch === '.' ? 0 : Number(ch))) : null;
}

export const formatDigits = (digits: Digits): string => digits.join('');

export const isFilledRight = (digits: Digits): boolean =>
  UNITS.every((unit) => new Set(unit.map((c) => digits[c])).size === 9) && !digits.includes(0);
