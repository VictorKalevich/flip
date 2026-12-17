import { colOf, rowOf } from '../domain/sudokuGrid';

export type KeyPress = Pick<KeyboardEvent, 'code' | 'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey'>;

export type KeyAction =
  | { type: 'move'; by: readonly [rows: number, cols: number] }
  | { type: 'digit'; digit: number; note: boolean }
  | { type: 'erase' | 'undo' | 'redo' | 'notes' | 'pause' | 'escape' };

const ACTIONS: Readonly<Record<string, KeyAction>> = {
  ArrowUp: { type: 'move', by: [-1, 0] },
  ArrowDown: { type: 'move', by: [1, 0] },
  ArrowLeft: { type: 'move', by: [0, -1] },
  ArrowRight: { type: 'move', by: [0, 1] },
  Backspace: { type: 'erase' },
  Delete: { type: 'erase' },
  Digit0: { type: 'erase' },
  Numpad0: { type: 'erase' },
  KeyN: { type: 'notes' },
  KeyP: { type: 'pause' },
  Escape: { type: 'escape' },
};

/** Действие по месту клавиши (`code`): в русской раскладке те же клавиши. */
export function keyAction({ code, shiftKey, ctrlKey, metaKey, altKey }: KeyPress): KeyAction | null {
  if (altKey) return null;
  if (ctrlKey || metaKey) {
    if (code === 'KeyZ') return { type: shiftKey ? 'redo' : 'undo' };
    return code === 'KeyY' ? { type: 'redo' } : null;
  }
  const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code)?.[1];
  return digit ? { type: 'digit', digit: Number(digit), note: shiftKey } : (ACTIONS[code] ?? null);
}

const CENTER = 40;
const clamp = (n: number) => Math.min(8, Math.max(0, n));

export function moveCell(cell: number | null, [rows, cols]: readonly [number, number]): number {
  return cell === null ? CENTER : clamp(rowOf(cell) + rows) * 9 + clamp(colOf(cell) + cols);
}
