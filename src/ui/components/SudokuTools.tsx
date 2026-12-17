import { Fragment, type ReactNode } from 'react';

export interface Tool {
  label: string;
  /** Подпись для VoiceOver, если видимой мало. */
  ariaLabel?: string;
  icon: ReactNode;
  /** Для включаемых. */
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

interface SudokuToolsProps {
  /** Правка поля и остальные действия; помещаются в один ряд — показываются вместе. */
  edit: readonly Tool[];
  other: readonly Tool[];
}

/** В ряду не больше пяти: шесть подписей не помещаются на телефоне. */
const MAX_IN_ROW = 5;

/** Действия с подписями под полем (design.md «Действия с подписью»). */
export function SudokuTools({ edit, other }: SudokuToolsProps) {
  const rows = edit.length + other.length <= MAX_IN_ROW ? [[...edit, ...other]] : [edit, other];
  return (
    <Fragment>
      {rows.map((row, i) => (
        <div key={i} className="tools">
          {row.map(({ label, ariaLabel, icon, pressed, disabled, onClick }) => (
            <button
              key={label}
              type="button"
              className="tool"
              disabled={disabled}
              aria-pressed={pressed}
              aria-label={ariaLabel}
              onClick={onClick}
            >
              {icon}
              <span>{label}</span>
            </button>
          ))}
        </div>
      ))}
    </Fragment>
  );
}
