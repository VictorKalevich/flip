import type { CSSProperties } from 'react';
import { type Equation, equationLines } from '../../domain/equations';
import { textLength } from '../../domain/mathExpr';
import type { Strings } from '../../i18n/i18n';
import { MathView } from './MathView';

/** Место под фигурную скобку системы, в знаках. */
const BRACE_LENGTH = 2;

function Brace() {
  return (
    <svg className="equation__brace" viewBox="0 0 10 40" preserveAspectRatio="none" fill="none" stroke="currentColor" aria-hidden>
      <path d="M9 1C5 1 5 4 5 10S5 20 1 20C5 20 5 24 5 30S5 39 9 39" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Уравнение или система крупно (design.md «Игра „Уравнения“»): размер текста — по самой длинной строке. */
export function EquationText({ equation, s }: { equation: Equation; s: Strings }) {
  const lines = equationLines(equation);
  const system = lines.length > 1;
  const length = Math.ceil(Math.max(...lines.map(textLength))) + (system ? BRACE_LENGTH : 0);
  return (
    <div className={system ? 'equation equation--system' : 'equation'} style={{ '--len': length } as CSSProperties} aria-live="polite">
      {system && (
        <>
          <Brace />
          <span className="sr-only">{s.equationSystem}</span>
        </>
      )}
      <div>
        {lines.map((line, i) => (
          <p key={i}>
            <MathView tokens={line} s={s} />
          </p>
        ))}
      </div>
    </div>
  );
}
