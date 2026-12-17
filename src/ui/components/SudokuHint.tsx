import { colOf, rowOf } from '../../domain/sudokuGrid';
import type { Hint, HintStep } from '../../domain/sudokuHints';
import type { Strings } from '../../i18n/i18n';
import { Cross } from './Icons';

interface SudokuHintProps {
  hint: Hint;
  step: number;
  s: Strings;
  onStep: (step: number) => void;
  onPlace: () => void;
  onClose: () => void;
}

const NOWHERE = 'box';

function explain({ technique, digits, ends, unit, across }: HintStep, s: Strings): string {
  const list = digits.length === 1 ? String(digits[0]) : s.digitList(digits.slice(0, -1).join(', '), digits[digits.length - 1]!);
  const here = unit ?? NOWHERE;
  const there = across ?? here;
  if (ends) {
    const [first, last] = ends.map(([cell, digit]) => s.digitAt(digit, rowOf(cell) + 1, colOf(cell) + 1)) as [string, string];
    return technique === 'turbot' ? s.turbotText(first, last) : s.chainText(first, last);
  }
  if (technique === 'xWing' || technique === 'swordfish') return s.fishText(list, s.unitsIn[here], s.unitsIn[there], s.unitsOf[there]);
  return s.techniqueTexts[technique as keyof typeof s.techniqueTexts](list, s.unitIn[here], s.unitOf[there]);
}

/** Заголовок и объяснение шага — и для VoiceOver. */
export function hintText(hint: Hint, step: number, s: Strings): { title: string; text: string } {
  if (hint.kind === 'mistake') return { title: s.hintMistake, text: s.hintMistakeText };
  const current = hint.steps[step];
  if (!current) return { title: s.hintPlain, text: s.hintPlainText };
  return { title: s.techniqueNames[current.technique], text: explain(current, s) };
}

/** Подсказка по шагам: приём, почему он верен, и цифра в конце (design.md «Панель подсказки», фича 014). */
export function SudokuHint({ hint, step, s, onStep, onPlace, onClose }: SudokuHintProps) {
  const { title, text } = hintText(hint, step, s);
  const total = hint.steps.length;
  const last = step >= total - 1;
  return (
    <section className="panel hint" aria-labelledby="hint-title">
      <div className="hint__head">
        <h2 className="hint__title" id="hint-title">
          {title}
        </h2>
        {total > 1 && <span className="hint__count">{s.score(step + 1, total)}</span>}
        <button type="button" className="icon-btn" aria-label={s.close} onClick={onClose}>
          <Cross />
        </button>
      </div>
      <p className="hint__text">{text}</p>
      <div className="color-actions">
        {step > 0 && (
          <button type="button" className="btn" onClick={() => onStep(step - 1)}>
            {s.back}
          </button>
        )}
        {last ? (
          <button type="button" className="btn btn--primary" onClick={onPlace}>
            {s.placeDigit(hint.digit)}
          </button>
        ) : (
          <button type="button" className="btn btn--primary" onClick={() => onStep(step + 1)}>
            {s.nextStep}
          </button>
        )}
      </div>
    </section>
  );
}
