import { MARK_COLORS, type SudokuGame, digitsLeft, hasColors } from '../../domain/sudokuGame';
import type { Strings } from '../../i18n/i18n';
import { Backspace } from './Icons';

/** Что ставят клавиши: цифру, пометку или цвет клетки. */
export type InputMode = 'digit' | 'note' | 'color';

interface SudokuKeypadProps {
  game: SudokuGame;
  mode: InputMode;
  /** Выбрана ли клетка; без неё клавиша цифры выделяет цифру на поле. */
  selected: boolean;
  /** Выделенная цифра. */
  digit: number | null;
  s: Strings;
  onDigit: (digit: number) => void;
  onColor: (color: number) => void;
  onErase: () => void;
  onClearColors: () => void;
}

/** Клавиши под полем: цифры или цвета меток (design.md «Клавиши цифр», «Клавиши меток»). */
export function SudokuKeypad({ game, mode, selected, digit, s, onDigit, onColor, onErase, onClearColors }: SudokuKeypadProps) {
  const erase = (
    <button type="button" className="key" aria-label={s.erase} onClick={onErase}>
      <Backspace />
    </button>
  );

  if (mode === 'color') {
    return (
      <div className="keypad">
        {MARK_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            className="key key--mark"
            data-color={color}
            aria-label={s.markColor(s.markNames[color])}
            onClick={() => onColor(color)}
          >
            <span className="key__color" />
          </button>
        ))}
        {erase}
        <button type="button" className="key key--wide" disabled={!hasColors(game)} onClick={onClearColors}>
          {s.clearColors}
        </button>
      </div>
    );
  }

  return (
    <div className={mode === 'note' ? 'keypad keypad--notes' : 'keypad'}>
      {digitsLeft(game).map((left, i) => (
        <button
          key={i}
          type="button"
          className="key"
          disabled={selected && left === 0}
          aria-pressed={selected ? undefined : digit === i + 1}
          aria-label={s.digitKey(i + 1, left)}
          onClick={() => onDigit(i + 1)}
        >
          <span className="key__digit">{i + 1}</span>
          <span className="key__left">{left}</span>
        </button>
      ))}
      {erase}
    </div>
  );
}
