import { memo } from 'react';
import { type SudokuGame, errorCells, shownDigits } from '../../domain/sudokuGame';
import { CELLS, colOf, rowOf, sees } from '../../domain/sudokuGrid';
import { digitBit } from '../../domain/sudokuSolver';
import type { Strings } from '../../i18n/i18n';

interface SudokuBoardProps {
  game: SudokuGame;
  selected: number | null;
  s: Strings;
  onSelect: (cell: number) => void;
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

/** Поле судоку (design.md «Поле судоку»): размер клетки — в стилях, от свободного места. */
function SudokuBoardView({ game, selected, s, onSelect }: SudokuBoardProps) {
  const digits = shownDigits(game);
  const errors = errorCells(game);
  const selectedDigit = selected === null ? 0 : digits[selected]!;

  const kindOf = (cell: number) => {
    if (digits[cell] === 0) return undefined;
    if (game.givens[cell] !== 0) return 'given';
    return game.hinted.includes(cell) || digits[cell] !== game.values[cell] ? 'help' : 'player';
  };
  const markOf = (cell: number) => {
    if (selected === null) return undefined;
    if (cell === selected) return 'selected';
    if (selectedDigit !== 0 && digits[cell] === selectedDigit) return 'same';
    return sees(selected, cell) ? 'peer' : undefined;
  };
  const labelOf = (cell: number, notes: readonly number[]) => {
    const digit = digits[cell]!;
    const kind = kindOf(cell);
    if (!kind) return notes.length > 0 ? s.cellNotes(notes.join(', ')) : s.empty;
    if (errors[cell]) return s.cellError(digit);
    return kind === 'given' ? s.cellGiven(digit) : kind === 'help' ? s.cellHelp(digit) : String(digit);
  };

  return (
    <div className="sudoku-area">
      <div className="sudoku" role="group" aria-label={s.sudokuBoard}>
        {CELLS.map((cell) => {
          const notes = digits[cell] === 0 ? DIGITS.filter((d) => game.notes[cell]! & digitBit(d)) : [];
          return (
            <button
              key={cell}
              type="button"
              className="sudoku__cell"
              data-kind={kindOf(cell)}
              data-mark={markOf(cell)}
              data-error={errors[cell] || undefined}
              aria-pressed={cell === selected}
              aria-label={s.cellAt(rowOf(cell) + 1, colOf(cell) + 1, labelOf(cell, notes))}
              onClick={() => onSelect(cell)}
            >
              {digits[cell] || null}
              {notes.length > 0 && (
                <span className="sudoku__notes" aria-hidden>
                  {notes.map((d) => (
                    <span key={d} style={{ gridArea: `${Math.ceil(d / 3)} / ${((d - 1) % 3) + 1}` }}>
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
    a.s === b.s &&
    a.onSelect === b.onSelect &&
    a.game.values === b.game.values &&
    a.game.notes === b.game.notes &&
    a.game.hinted === b.game.hinted &&
    a.game.revealed === b.game.revealed,
);
