import { describe, expect, it } from 'vitest';
import { type KeyPress, keyAction, moveCell } from './sudokuKeys';

const press = (code: string, mods: Partial<KeyPress> = {}): KeyPress => ({
  code,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
});

describe('клавиатура «Судоку» (014 US8)', () => {
  it('цифры — верхний ряд и цифровой блок; с Shift — пометка', () => {
    expect(keyAction(press('Digit7'))).toEqual({ type: 'digit', digit: 7, note: false });
    expect(keyAction(press('Numpad3'))).toEqual({ type: 'digit', digit: 3, note: false });
    expect(keyAction(press('Digit7', { shiftKey: true }))).toEqual({ type: 'digit', digit: 7, note: true });
  });

  it('стереть, пометки, пауза, снять выбор — по месту клавиши: раскладка не важна', () => {
    for (const code of ['Backspace', 'Delete', 'Digit0', 'Numpad0']) expect(keyAction(press(code))).toEqual({ type: 'erase' });
    expect(keyAction(press('KeyN'))).toEqual({ type: 'notes' });
    expect(keyAction(press('KeyP'))).toEqual({ type: 'pause' });
    expect(keyAction(press('Escape'))).toEqual({ type: 'escape' });
  });

  it.each([{ ctrlKey: true }, { metaKey: true }])('отменить и вернуть: %j', (mod) => {
    expect(keyAction(press('KeyZ', mod))).toEqual({ type: 'undo' });
    expect(keyAction(press('KeyZ', { ...mod, shiftKey: true }))).toEqual({ type: 'redo' });
    expect(keyAction(press('KeyY', mod))).toEqual({ type: 'redo' });
    expect(keyAction(press('Digit7', mod))).toBeNull();
  });

  it('остальное не перехватывается', () => {
    for (const code of ['KeyZ', 'Tab', 'Enter', 'Space', 'F5']) expect(keyAction(press(code))).toBeNull();
    expect(keyAction(press('KeyN', { altKey: true }))).toBeNull();
  });

  it('стрелки двигают выбор по полю и не выходят за край; без выбора — в центр', () => {
    const go = (from: number | null, code: string) => {
      const action = keyAction(press(code));
      return action?.type === 'move' ? moveCell(from, action.by) : null;
    };
    expect(go(40, 'ArrowUp')).toBe(31);
    expect(go(40, 'ArrowDown')).toBe(49);
    expect(go(40, 'ArrowLeft')).toBe(39);
    expect(go(40, 'ArrowRight')).toBe(41);
    expect(go(8, 'ArrowRight')).toBe(8);
    expect(go(9, 'ArrowLeft')).toBe(9);
    expect(go(3, 'ArrowUp')).toBe(3);
    expect(go(null, 'ArrowUp')).toBe(40);
  });
});
