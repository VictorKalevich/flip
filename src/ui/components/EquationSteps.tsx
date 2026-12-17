import type { Step } from '../../domain/equationTemplates';
import { lineTokens } from '../../domain/equations';
import type { Strings } from '../../i18n/i18n';
import { MathView } from './MathView';

/** Разбор решения: что делаем и что получилось (design.md «Игра „Уравнения“», фича 015). */
export function EquationSteps({ steps, s }: { steps: readonly Step[]; s: Strings }) {
  return (
    <ol className="equation-steps">
      {steps.map(({ note, numbers, equations }, i) => (
        <li key={i}>
          <p className="equation-steps__note">{s.stepNotes[note](numbers[0] ?? 0, numbers[1] ?? 0)}</p>
          <p className="equation-steps__lines">
            {equations.map((line, j) => (
              <span key={j}>
                <MathView tokens={lineTokens(line)} s={s} />
              </span>
            ))}
          </p>
        </li>
      ))}
    </ol>
  );
}
