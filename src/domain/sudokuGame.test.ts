import { describe, expect, it } from 'vitest';
import {
  type SudokuGame,
  addTime,
  clearNotes,
  digitsLeft,
  enterDigit,
  eraseCell,
  errorCells,
  fillNotes,
  hasNotes,
  hintCell,
  isAssisted,
  isFinished,
  isSolved,
  newSudokuGame,
  openHint,
  revealAnswer,
  shownDigits,
  toggleNote,
  undo,
  usesAutoNotes,
} from './sudokuGame';
import { SUDOKU_LEVELS, type SudokuLevel } from './sudokuGenerator';
import { CELLS, parseDigits } from './sudokuGrid';
import { digitBit } from './sudokuSolver';

// Строка 1: 5 3 . | . 7 . | . . .   решение: 5 3 4 | 6 7 8 | 9 1 2
const givens = parseDigits('530070000600195000098000060800060003400803001700020006060000280000419005000080079')!;
const solution = parseDigits('534678912672195348198342567859761423426853791713924856961537284287419635345286179')!;
const start = (level: SudokuLevel = 'medium'): SudokuGame => newSudokuGame({ level, givens, solution });
const notes = (...digits: number[]) => digits.reduce((m, d) => m | digitBit(d), 0);
const errors = (game: SudokuGame) => CELLS.filter((c) => errorCells(game)[c]);
/** Всё решено, кроме указанных клеток. */
const almost = (...cells: number[]): SudokuGame => ({
  ...start(),
  values: solution.map((d, c) => (cells.includes(c) ? 0 : d)),
});

describe('новая игра', () => {
  it('на поле только условие, время 0', () => {
    const game = start('hard');
    expect(game).toMatchObject({ level: 'hard', values: givens, hinted: [], revealed: false, elapsedMs: 0, history: [] });
    expect(game.notes).toEqual(CELLS.map(() => 0));
    expect(isFinished(game)).toBe(false);
    expect(isAssisted(game)).toBe(false);
  });
});

describe('цифра (009 FR-006)', () => {
  it('ставится в пустую клетку и заменяется другой', () => {
    const game = enterDigit(enterDigit(start(), 2, 1), 2, 4);
    expect(game.values[2]).toBe(4);
    expect(start().values[2]).toBe(0);
  });

  it('повторное нажатие той же цифры убирает её', () => {
    expect(enterDigit(enterDigit(start(), 2, 4), 2, 4).values[2]).toBe(0);
  });

  it('убирает пометки в клетке и такую же пометку в связанных клетках', () => {
    let game = start();
    for (const cell of [2, 3, 10, 40]) game = toggleNote(game, cell, 4);
    game = toggleNote(toggleNote(game, 2, 1), 3, 6);
    game = enterDigit(game, 2, 4);
    expect([2, 3, 10, 40].map((cell) => game.notes[cell])).toEqual([0, notes(6), 0, notes(4)]);
  });

  it('условие не меняется и в историю не попадает', () => {
    const game = start();
    expect(enterDigit(game, 0, 1)).toBe(game);
    expect(eraseCell(game, 0)).toBe(game);
    expect(toggleNote(game, 0, 1)).toBe(game);
  });
});

describe('пометки', () => {
  it('ставятся и снимаются только в пустой клетке', () => {
    const game = toggleNote(toggleNote(start(), 2, 4), 2, 1);
    expect(game.notes[2]).toBe(notes(1, 4));
    expect(toggleNote(game, 2, 4).notes[2]).toBe(notes(1));
    const filled = enterDigit(game, 2, 4);
    expect(toggleNote(filled, 2, 1)).toBe(filled);
  });

  it('«Заполнить» ставит все возможные цифры во все пустые клетки (FR-007)', () => {
    const game = fillNotes(enterDigit(start('hard'), 3, 6));
    expect(game.notes[2]).toBe(notes(1, 2, 4));
    expect(game.notes[0]).toBe(0);
    expect(game.notes[3]).toBe(0);
    expect(fillNotes(game)).toBe(game);
    expect(undo(game).notes[2]).toBe(0);
  });

  it('«Убрать» стирает все пометки, цифры остаются; отмена возвращает', () => {
    const filled = toggleNote(fillNotes(enterDigit(start('hard'), 3, 6)), 2, 1);
    expect(hasNotes(filled)).toBe(true);
    const cleared = clearNotes(filled);
    expect(hasNotes(cleared)).toBe(false);
    expect(cleared.values).toEqual(filled.values);
    expect(undo(cleared).notes).toEqual(filled.notes);
    expect(hasNotes(start())).toBe(false);
    expect(clearNotes(cleared)).toBe(cleared);
    const finished = revealAnswer(filled);
    expect(clearNotes(finished)).toBe(finished);
  });

  it('все пометки сразу — начиная со «Сложного» (010 FR-006)', () => {
    expect(SUDOKU_LEVELS.map(usesAutoNotes)).toEqual([false, false, true, true, true, true]);
  });
});

describe('стирание', () => {
  it('цифру, а в клетке без цифры — все пометки', () => {
    expect(eraseCell(enterDigit(start(), 2, 4), 2).values[2]).toBe(0);
    expect(eraseCell(toggleNote(start(), 2, 4), 2).notes[2]).toBe(0);
    const game = start();
    expect(eraseCell(game, 2)).toBe(game);
  });
});

describe('отмена', () => {
  it('возвращает цифры и пометки шаг за шагом до начала', () => {
    const noted = toggleNote(toggleNote(start(), 2, 4), 3, 4);
    const game = enterDigit(noted, 2, 4);
    expect(undo(game)).toMatchObject({ values: noted.values, notes: noted.notes });
    const back = undo(undo(undo(game)));
    expect(back).toMatchObject({ values: givens, history: [] });
    expect(undo(back)).toBe(back);
  });

  it('время не возвращается', () => {
    expect(undo(addTime(enterDigit(start(), 2, 4), 5000)).elapsedMs).toBe(5000);
  });
});

describe('ошибки (FR-009)', () => {
  it('повтор в строке, столбце и квадрате отмечен в обеих клетках', () => {
    expect(errors(enterDigit(start(), 2, 5))).toEqual([0, 2]);
    expect(errors(enterDigit(start(), 2, 8))).toEqual([2, 20]);
    expect(errors(start())).toEqual([]);
  });

  it('неверная цифра без повтора видна только на «Лёгком»', () => {
    expect(errors(enterDigit(start('easy'), 2, 1))).toEqual([2]);
    for (const level of SUDOKU_LEVELS.slice(1)) expect(errors(enterDigit(start(level), 2, 1))).toEqual([]);
  });
});

describe('остаток цифр (FR-008)', () => {
  it('сколько раз ещё поставить каждую цифру', () => {
    expect(digitsLeft(start())).toEqual([6, 7, 6, 7, 6, 4, 6, 4, 5]);
    expect(digitsLeft(almost(2))).toEqual([0, 0, 0, 1, 0, 0, 0, 0, 0]);
  });

  it('не меньше 0, даже если цифра поставлена лишний раз', () => {
    expect(digitsLeft(enterDigit(almost(2), 2, 5))[4]).toBe(0);
  });
});

describe('время (FR-005)', () => {
  it('накапливается, после конца игры стоит', () => {
    expect(addTime(addTime(start(), 250), 250).elapsedMs).toBe(500);
    const solved = enterDigit(addTime(almost(2), 900), 2, 4);
    expect(addTime(solved, 250)).toBe(solved);
    const revealed = revealAnswer(start());
    expect(addTime(revealed, 250)).toBe(revealed);
  });
});

describe('конец игры', () => {
  it('последняя верная цифра — решено, дальше поле не меняется', () => {
    const game = enterDigit(almost(2), 2, 4);
    expect(isSolved(game)).toBe(true);
    expect(isFinished(game)).toBe(true);
    expect(isAssisted(game)).toBe(false);
    expect(enterDigit(game, 2, 1)).toBe(game);
    expect(undo(game)).toBe(game);
  });

  it('всё заполнено с ошибкой — не решено, ошибка видна', () => {
    const game = enterDigit(almost(2), 2, 1);
    expect(isSolved(game)).toBe(false);
    expect(errors(game)).toContain(2);
  });
});

describe('подсказка (FR-010)', () => {
  it('в выбранной пустой или неверной клетке', () => {
    expect(hintCell(start(), 40)).toBe(40);
    expect(hintCell(enterDigit(start(), 2, 1), 2)).toBe(2);
  });

  it('иначе — в первой неверной, а без ошибок — в той, что легче найти', () => {
    const wrong = enterDigit(enterDigit(start(), 60, 1), 2, 1);
    expect(hintCell(wrong, null)).toBe(2);
    expect(hintCell(wrong, 0)).toBe(2);
    expect(hintCell(almost(57), null)).toBe(57);
    const cell = hintCell(start(), 0);
    expect(start().values[cell]).toBe(0);
  });

  it('открывает верную цифру, убирает пометки; клетку больше не изменить', () => {
    const game = openHint(toggleNote(enterDigit(start(), 2, 1), 3, 4), 2);
    expect(game.values[2]).toBe(4);
    expect(game.notes[3]).toBe(0);
    expect(game.hinted).toEqual([2]);
    expect(isAssisted(game)).toBe(true);
    expect(enterDigit(game, 2, 1)).toBe(game);
    expect(eraseCell(game, 2)).toBe(game);
  });

  it('отмена возвращает ходы, но не убирает подсказку; пустых отмен нет', () => {
    const before = enterDigit(enterDigit(start(), 2, 1), 3, 6);
    const game = openHint(before, 2);
    const back = undo(game);
    expect(back.values[2]).toBe(4);
    expect(back.values[3]).toBe(0);
    expect(back.history).toEqual([]);
    expect(back.hinted).toEqual([2]);
  });

  it('число не ограничено: подсказками можно открыть всё', () => {
    let game = start('extreme');
    while (!isFinished(game)) game = openHint(game, hintCell(game, null));
    expect(game.values).toEqual(solution);
    expect(game.hinted).toHaveLength(51);
    expect(isAssisted(game)).toBe(true);
  });
});

describe('ответ (FR-010)', () => {
  it('показывает решение и заканчивает игру; поставленное сохраняется', () => {
    const game = revealAnswer(enterDigit(start(), 2, 1));
    expect(isFinished(game)).toBe(true);
    expect(isSolved(game)).toBe(false);
    expect(isAssisted(game)).toBe(true);
    expect(shownDigits(game)).toEqual(solution);
    expect(game.values[2]).toBe(1);
    expect(shownDigits(start())).toEqual(givens);
    expect(enterDigit(game, 3, 6)).toBe(game);
    expect(errors(game)).toEqual([]);
    expect(digitsLeft(game)).toEqual(CELLS.slice(0, 9).map(() => 0));
  });
});
