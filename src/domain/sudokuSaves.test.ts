import { describe, expect, it } from 'vitest';
import { type SudokuGame, addTime, enterDigit, newSudokuGame, openHint, toggleNote } from './sudokuGame';
import type { SudokuLevel } from './sudokuGenerator';
import { parseDigits } from './sudokuGrid';
import { parseGames, serializeGames } from './sudokuSaves';

const givens = parseDigits('530070000600195000098000060800060003400803001700020006060000280000419005000080079')!;
const solution = parseDigits('534678912672195348198342567859761423426853791713924856961537284287419635345286179')!;

function played(level: SudokuLevel): SudokuGame {
  const game = toggleNote(enterDigit(newSudokuGame({ level, givens, solution }), 2, 1), 5, 8);
  return addTime(openHint(game, 3), 754_000);
}

describe('незаконченные игры (009 FR-013)', () => {
  it('поле, пометки, подсказки и время сохраняются по уровням; история отмены — нет', () => {
    const games = { easy: played('easy'), hard: played('hard') };
    const restored = parseGames(JSON.stringify(serializeGames(games)));
    expect(Object.keys(restored)).toEqual(['easy', 'hard']);
    expect(restored.hard).toEqual({ ...games.hard, history: [] });
    expect(restored.hard).toMatchObject({ level: 'hard', hinted: [3], elapsedMs: 754_000, revealed: false });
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
