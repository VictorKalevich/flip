import { type Equation, answersOf, equationLines } from '../../domain/equations';
import type { Token } from '../../domain/mathExpr';
import type { Strings } from '../../i18n/i18n';
import { MathView } from './MathView';

const inLine = (lines: readonly Token[][]): Token[] => lines.flatMap((line, i) => (i > 0 ? [', ', ...line] : line));

/** Уравнение с ответом в итоге серии. */
export function EquationRow({ equation, s }: { equation: Equation; s: Strings }) {
  return (
    <>
      <MathView tokens={inLine(equationLines(equation))} s={s} />
      <p className="series__answer">
        <MathView tokens={inLine(answersOf(equation))} s={s} />
      </p>
    </>
  );
}
