import { describe, expect, it } from 'vitest';
import {
  type SudokuGame,
  addTime,
  enterDigit,
  fillNotes,
  fork,
  newSudokuGame,
  openHint,
  redo,
  returnToFork,
  setColor,
  toggleNote,
  undo,
  withHelp,
} from './sudokuGame';
import type { SudokuLevel } from './sudokuGenerator';
import { CELLS, parseDigits } from './sudokuGrid';
import { parseGames, serializeGames } from './sudokuSaves';

const givens = parseDigits('530070000600195000098000060800060003400803001700020006060000280000419005000080079')!;
const solution = parseDigits('534678912672195348198342567859761423426853791713924856961537284287419635345286179')!;
const start = (level: SudokuLevel) => newSudokuGame({ level, givens, solution });

function played(level: SudokuLevel): SudokuGame {
  const game = toggleNote(enterDigit(start(level), 2, 1), 5, 8);
  return addTime(openHint(game, 3), 754_000);
}

const restore = (game: SudokuGame) => parseGames(JSON.stringify(serializeGames({ [game.level]: game })))[game.level];

describe('незаконченные игры (009 FR-013)', () => {
  it('поле, пометки, подсказки и время сохраняются по уровням', () => {
    const games = { easy: played('easy'), hard: played('hard') };
    const restored = parseGames(JSON.stringify(serializeGames(games)));
    expect(Object.keys(restored)).toEqual(['easy', 'hard']);
    expect(restored.hard).toEqual(games.hard);
    expect(restored.hard).toMatchObject({ level: 'hard', hinted: [3], elapsedMs: 754_000, revealed: false, help: 'hint' });
  });

  it.each([null, '', 'мусор', '[]', 'null', '{"unknown":{}}'])('%j — игр нет', (raw) => {
    expect(parseGames(raw)).toEqual({});
  });

  const saved = serializeGames({ hard: played('hard') }).hard!;
  it.each<[string, object]>([
    ['решение с ошибкой', { solution: `4${saved.solution.slice(1)}` }],
    ['условие не из решения', { givens: `1${saved.givens.slice(1)}` }],
    ['стёрта цифра условия', { values: `0${saved.values.slice(1)}` }],
    ['короткое поле', { values: saved.values.slice(1) }],
    ['поле не строкой', { givens: 5 }],
    ['не 81 пометка', { notes: saved.notes.slice(1) }],
    ['неверная пометка', { notes: [...saved.notes.slice(1), 512] }],
    ['подсказка вне поля', { hinted: [81] }],
    ['подсказка с неверной цифрой', { hinted: [2] }],
    ['отрицательное время', { elapsedMs: -1 }],
    ['время не числом', { elapsedMs: '5' }],
    ['уже решено', { values: saved.solution }],
  ])('%s — игры этого уровня нет, остальные читаются', (_name, patch) => {
    const raw = JSON.stringify({ hard: { ...saved, ...patch }, medium: saved });
    expect(Object.keys(parseGames(raw))).toEqual(['medium']);
  });
});

describe('история, метки и развилки (014 FR-003, FR-009)', () => {
  function long(): SudokuGame {
    let game = fillNotes(enterDigit(start('insane'), 2, 4));
    game = setColor(setColor(game, 0, 2), 40, 4);
    game = enterDigit(fork(enterDigit(fork(game), 3, 6)), 5, 8);
    game = enterDigit(returnToFork(game), 10, 7);
    return undo(undo(withHelp(game, 'check')));
  }

  it('сохраняются: отмена, возврат и «Вернуться» работают дальше', () => {
    const game = long();
    const restored = restore(game)!;
    expect(restored).toEqual(game);
    expect(redo(redo(restored))).toEqual(redo(redo(game)));
    let [a, b] = [restored, game];
    for (let i = 0; i < 10; i++) [a, b] = [undo(a), undo(b)];
    expect(a).toEqual(b);
    expect(a.values).toEqual(givens);
  });

  it('история занимает мало места', () => {
    let game = fillNotes(start('insane'));
    for (let i = 0; i < 200; i++) game = toggleNote(game, 2, 1 + (i % 9));
    expect(JSON.stringify(serializeGames({ insane: game })).length).toBeLessThan(12_000);
  });

  it('игра прежней версии читается: отменять нечего, подсказка — помощь', () => {
    const { givens: g, solution: sol, values, notes, hinted, elapsedMs } = serializeGames({ hard: played('hard') }).hard!;
    const old = { givens: g, solution: sol, values, notes, hinted, elapsedMs };
    const game = parseGames(JSON.stringify({ hard: old })).hard!;
    expect(game).toMatchObject({ history: [], future: [], depth: 0, help: 'hint', colors: CELLS.map(() => 0) });
    expect(parseGames(JSON.stringify({ hard: { ...old, hinted: [] } })).hard!.help).toBeNull();
  });

  const saved = serializeGames({ insane: long() }).insane!;
  it.each<[string, object]>([
    ['метка неизвестного цвета', { colors: `5${saved.colors.slice(1)}` }],
    ['слои не списком', { layers: 'x' }],
    ['отрицательная глубина', { depth: -1 }],
    ['история не списком', { history: 7 }],
    ['ход без конца', { history: [[0, 2, 4]] }],
    ['клетка вне поля', { history: [[0, 81, 4, 0, 0, 0]] }],
    ['ход меняет условие', { history: [[0, 0, 1, 0, 0, 0]] }],
    ['ход в будущем не числами', { future: [[0, 2, 'x', 0, 0, 0]] }],
  ])('%s — игра без истории, меток и развилок', (_name, patch) => {
    const game = parseGames(JSON.stringify({ insane: { ...saved, ...patch } })).insane!;
    expect(game.values).toEqual(long().values);
    expect(game).toMatchObject({ history: [], future: [], depth: 0, colors: CELLS.map(() => 0), layers: CELLS.map(() => 0) });
  });
});
