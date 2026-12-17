import { memo } from 'react';
import { type SudokuGame, errorCells, shownDigits } from '../../domain/sudokuGame';
import { CELLS, colOf, rowOf, sees } from '../../domain/sudokuGrid';
import type { HintStep } from '../../domain/sudokuHints';
import { digitBit } from '../../domain/sudokuSolver';
import type { Strings } from '../../i18n/i18n';

interface SudokuBoardProps {
  game: SudokuGame;
  selected: number | null;
  /** Какую цифру выделить, когда клетка не выбрана. */
  digit: number | null;
  /** Неверные цифры после «Проверить». */
  wrong: readonly boolean[] | null;
  /** Шаг открытой подсказки. */
  hint: HintStep | null;
  s: Strings;
  onSelect: (cell: number) => void;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Поле судоку (design.md «Поле судоку»): размер клетки — в стилях, от свободного места. */
function SudokuBoardView({ game, selected, digit, wrong, hint, s, onSelect }: SudokuBoardProps) {
  const digits = shownDigits(game);
  const errors = errorCells(game).map((error, cell) => error || wrong?.[cell] === true);
  const marked = selected === null ? (digit ?? 0) : digits[selected]!;
  const removed = new Map(hint?.removed);

  const kindOf = (cell: number) => {
    if (digits[cell] === 0) return undefined;
    if (game.givens[cell] !== 0) return 'given';
    return game.hinted.includes(cell) || digits[cell] !== game.values[cell] ? 'help' : 'player';
  };
  const markOf = (cell: number) => {
    if (hint) {
      if (hint.cells.includes(cell)) return hint.place ? 'selected' : 'same';
      return hint.area.includes(cell) ? 'peer' : undefined;
    }
    if (cell === selected) return 'selected';
    if (marked !== 0 && digits[cell] === marked) return 'same';
    return selected !== null && sees(selected, cell) ? 'peer' : undefined;
  };
  const layerOf = (cell: number) => (kindOf(cell) === 'player' ? game.layers[cell]! : 0);
  const notesOf = (cell: number): number => {
    if (digits[cell] !== 0) return 0;
    if (!hint) return game.notes[cell]!;
    return hint.cells.includes(cell) || hint.area.includes(cell) || removed.has(cell) ? hint.options[cell]! : 0;
  };
  const noteMark = (cell: number, note: number) => {
    if (!hint) return note === marked ? 'key' : undefined;
    if ((removed.get(cell) ?? 0) & digitBit(note)) return 'gone';
    if (hint.ends) return hint.ends.some(([c, d]) => c === cell && d === note) ? 'key' : undefined;
    return hint.digits.includes(note) && hint.cells.includes(cell) ? 'key' : undefined;
  };
  const labelOf = (cell: number, notes: readonly number[]) => {
    const shown = digits[cell]!;
    const kind = kindOf(cell);
    if (!kind) return notes.length > 0 ? s.cellNotes(notes.join(', ')) : s.empty;
    if (errors[cell]) return s.cellError(shown);
    if (kind === 'given') return s.cellGiven(shown);
    if (kind === 'help') return s.cellHelp(shown);
    return layerOf(cell) > 0 ? s.cellFork(shown, layerOf(cell)) : String(shown);
  };

  return (
    <div className="sudoku-area">
      <div className="sudoku" role="group" aria-label={s.sudokuBoard}>
        {CELLS.map((cell) => {
          const mask = notesOf(cell);
          const notes = mask ? DIGITS.filter((d) => mask & digitBit(d)) : [];
          const color = game.colors[cell] as keyof Strings['markNames'] | 0;
          const label = labelOf(cell, notes);
          return (
            <button
              key={cell}
              type="button"
              className="sudoku__cell"
              data-kind={kindOf(cell)}
              data-mark={markOf(cell)}
              data-error={errors[cell] || undefined}
              data-color={color || undefined}
              data-fork={Math.min(layerOf(cell), 2) || undefined}
              aria-pressed={cell === selected}
              aria-label={s.cellAt(rowOf(cell) + 1, colOf(cell) + 1, color ? s.cellMarked(label, s.markNames[color]) : label)}
              onClick={() => onSelect(cell)}
            >
              {digits[cell] || null}
              {notes.length > 0 && (
                <span className="sudoku__notes" aria-hidden>
                  {notes.map((d) => (
                    <span key={d} data-note={noteMark(cell, d)} style={{ gridArea: `${Math.ceil(d / 3)} / ${((d - 1) % 3) + 1}` }}>
                      {d}
                    </span>
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Время меняет игру 4 раза в секунду, поле перерисовывается только после хода или выбора клетки. */
export const SudokuBoard = memo(
  SudokuBoardView,
  (a, b) =>
    a.selected === b.selected &&
    a.digit === b.digit &&
    a.wrong === b.wrong &&
    a.hint === b.hint &&
    a.s === b.s &&
    a.onSelect === b.onSelect &&
    a.game.values === b.game.values &&
    a.game.notes === b.game.notes &&
    a.game.colors === b.game.colors &&
    a.game.layers === b.game.layers &&
    a.game.hinted === b.game.hinted &&
    a.game.revealed === b.game.revealed,
);
