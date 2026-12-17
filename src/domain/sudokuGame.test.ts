import { describe, expect, it } from 'vitest';
import {
  type SudokuGame,
  addTime,
  canFillNotes,
  canReturn,
  clearColors,
  clearNotes,
  digitsLeft,
  enterDigit,
  eraseCell,
  errorCells,
  fillNotes,
  fork,
  hasColors,
  hasNotes,
  isAssisted,
  isFinished,
  isSolved,
  newSudokuGame,
  openHint,
  redo,
  returnToFork,
  revealAnswer,
  setColor,
  shownDigits,
  toggleNote,
  undo,
  usesExtraTools,
  withHelp,
  wrongCells,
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
    expect(game).toMatchObject({ level: 'hard', values: givens, hinted: [], revealed: false, elapsedMs: 0, history: [], future: [] });
    expect(game).toMatchObject({ depth: 0, help: null });
    for (const list of [game.notes, game.colors, game.layers]) expect(list).toEqual(CELLS.map(() => 0));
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

  it('«Заполнить» ставит все возможные цифры в пустые клетки без пометок (FR-007, 014 FR-005)', () => {
    const noted = toggleNote(enterDigit(start('hard'), 3, 6), 5, 8);
    expect(canFillNotes(noted)).toBe(true);
    const game = fillNotes(noted);
    expect(game.notes[2]).toBe(notes(1, 2, 4));
    expect(game.notes[0]).toBe(0);
    expect(game.notes[3]).toBe(0);
    expect(game.notes[5]).toBe(notes(8));
    expect(canFillNotes(game)).toBe(false);
    expect(fillNotes(game)).toBe(game);
    expect(undo(game).notes).toEqual(noted.notes);
  });

  it('клетку, где ничего не подходит, «Заполнить» не трогает', () => {
    // В клетке 2 возможны только 1, 2 и 4 — все три рядом.
    const stuck = [1, 2, 4].reduce((game, digit, i) => enterDigit(game, [10, 11, 18][i]!, digit), start('hard'));
    const values = stuck.values.map((d, cell) => (cell === 10 ? 1 : cell === 11 ? 2 : cell === 18 ? 4 : d));
    const game = fillNotes({ ...stuck, values });
    expect(game.notes[2]).toBe(0);
    expect(canFillNotes(game)).toBe(false);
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

  it('«Заполнить», метки и развилки — начиная со «Сложного» (010 FR-006, 014 FR-008)', () => {
    expect(SUDOKU_LEVELS.map(usesExtraTools)).toEqual([false, false, true, true, true, true]);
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

const position = ({ values, notes: n, colors, layers, depth }: SudokuGame) => ({ values, notes: n, colors, layers, depth });

describe('«Вернуть» (014 FR-003)', () => {
  it('возвращает отменённое по порядку, новый ход убирает его', () => {
    const one = enterDigit(start(), 2, 4);
    const two = toggleNote(one, 3, 6);
    const back = undo(undo(two));
    expect(position(redo(back))).toEqual(position(one));
    const again = redo(redo(back));
    expect(position(again)).toEqual(position(two));
    expect(again.history).toHaveLength(2);
    expect(redo(again)).toBe(again);
    const other = enterDigit(undo(two), 3, 6);
    expect(other.future).toEqual([]);
    expect(redo(other)).toBe(other);
  });

  it('подсказка остаётся и после отмены, и после возврата', () => {
    const hinted = openHint(undo(enterDigit(start(), 2, 1)), 2);
    expect(redo(hinted).values[2]).toBe(4);
    expect(undo(hinted).values[2]).toBe(4);
  });
});

describe('развилки (014 US1)', () => {
  it('«Вернуться» восстанавливает поле на момент развилки', () => {
    const before = toggleNote(enterDigit(start('insane'), 2, 4), 3, 6);
    expect(canReturn(before)).toBe(false);
    expect(returnToFork(before)).toBe(before);
    const tried = eraseCell(enterDigit(enterDigit(fork(before), 3, 6), 5, 8), 2);
    expect(tried.depth).toBe(1);
    expect(tried.layers[3]).toBe(1);
    expect(tried.layers[2]).toBe(0);
    expect(canReturn(tried)).toBe(true);
    const back = returnToFork(tried);
    expect(position(back)).toEqual(position(before));
    expect(position(undo(back))).toEqual(position(tried));
  });

  it('вложенные — по одной', () => {
    const first = fork(enterDigit(start('insane'), 2, 4));
    const second = fork(enterDigit(first, 3, 6));
    const deep = enterDigit(second, 5, 8);
    expect([deep.layers[2], deep.layers[3], deep.layers[5], deep.depth]).toEqual([0, 1, 2, 2]);
    const once = returnToFork(deep);
    expect([once.values[5], once.values[3], once.depth]).toEqual([0, 6, 1]);
    const twice = returnToFork(once);
    expect([twice.values[3], twice.values[2], twice.depth]).toEqual([0, 4, 0]);
    expect(canReturn(twice)).toBe(false);
  });

  it('вторая развилка после возврата — к себе, а не к первой', () => {
    const back = returnToFork(enterDigit(fork(start('insane')), 2, 1));
    const moved = enterDigit(back, 2, 4);
    const tried = enterDigit(fork(moved), 3, 6);
    expect(position(returnToFork(tried))).toEqual(position(moved));
  });

  it('отмена убирает развилку; стёртая цифра теряет слой', () => {
    const forked = fork(start('insane'));
    expect(undo(forked).depth).toBe(0);
    expect(eraseCell(enterDigit(forked, 2, 4), 2).layers[2]).toBe(0);
  });

  it('подсказка внутри развилки остаётся и после возврата', () => {
    const back = returnToFork(openHint(enterDigit(fork(start('insane')), 3, 6), 2));
    expect([back.values[2], back.values[3]]).toEqual([4, 0]);
  });
});

describe('цветные метки (014 US5)', () => {
  it('ставятся на любую клетку, повтор снимает, отменяются как ходы', () => {
    const one = setColor(start('extreme'), 0, 2);
    expect(one.colors[0]).toBe(2);
    expect(setColor(one, 0, 3).colors[0]).toBe(3);
    expect(setColor(one, 0, 2).colors[0]).toBe(0);
    expect(setColor(one, 0, 0).colors[0]).toBe(0);
    expect(setColor(start(), 0, 0)).toEqual(start());
    expect(undo(one).colors[0]).toBe(0);
  });

  it('«Убрать все метки»', () => {
    const two = setColor(setColor(start('extreme'), 0, 2), 40, 1);
    expect(hasColors(two)).toBe(true);
    const none = clearColors(two);
    expect(hasColors(none)).toBe(false);
    expect(clearColors(none)).toBe(none);
  });
});

describe('проверка (014 US6)', () => {
  it('неверные цифры — и без повторов', () => {
    const game = enterDigit(enterDigit(start(), 2, 1), 3, 6);
    expect(CELLS.filter((c) => wrongCells(game)[c])).toEqual([2]);
    expect(wrongCells(start()).some(Boolean)).toBe(false);
  });

  it('помощь отмечена: игра не засчитывается', () => {
    const checked = withHelp(start(), 'check');
    expect(checked.help).toBe('check');
    expect(isAssisted(checked)).toBe(true);
    expect(withHelp(checked, 'check')).toBe(checked);
    const hinted = withHelp(checked, 'hint');
    expect(hinted.help).toBe('hint');
    expect(withHelp(hinted, 'check')).toBe(hinted);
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
  it('открывает верную цифру, убирает пометки; клетку больше не изменить', () => {
    const game = openHint(toggleNote(enterDigit(start(), 2, 1), 3, 4), 2);
    expect(game.values[2]).toBe(4);
    expect(game.notes[3]).toBe(0);
    expect(game.hinted).toEqual([2]);
    expect(game.help).toBe('hint');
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
    while (!isFinished(game)) game = openHint(game, game.values.indexOf(0));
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
