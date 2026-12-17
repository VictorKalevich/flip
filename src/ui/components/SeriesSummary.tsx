import type { EquationView } from '../../domain/equationGame';
import { answersOf, equationLines } from '../../domain/equations';
import type { Token } from '../../domain/mathExpr';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';
import { MathView } from './MathView';

interface SeriesSummaryProps {
  views: readonly EquationView[];
  timed: boolean;
  /** Выполнено задание дня. */
  note?: string;
  s: Strings;
  /** Нет — серия одна, как в задании дня. */
  onAgain?: () => void;
  onMenu: () => void;
}

const inLine = (lines: readonly Token[][]): Token[] => lines.flatMap((line, i) => (i > 0 ? [', ', ...line] : line));
const seconds = (ms: number) => Math.floor(ms / 1000);

/** Итог серии: все задачи с ответами, время (design.md «Игра „Уравнения“», фича 015). */
export function SeriesSummary({ views, timed, note, s, onAgain, onMenu }: SeriesSummaryProps) {
  const total = views.reduce((ms, { elapsedMs }) => ms + elapsedMs, 0);
  const problems = s.problems(views.length);
  return (
    <>
      <p className="series__total">
        {note ?? (timed ? s.summaryTime(problems, clock(seconds(total)), clock(seconds(total / views.length))) : problems)}
      </p>
      <ol className="panel settings series">
        {views.map(({ equation, number, elapsedMs }) => (
          <li key={number} className="row">
            <span className="series__n">{number}</span>
            <div className="series__math">
              <MathView tokens={inLine(equationLines(equation))} s={s} />
              <p className="series__answer">
                <MathView tokens={inLine(answersOf(equation))} s={s} />
              </p>
            </div>
            {timed && <span className="series__time">{clock(seconds(elapsedMs))}</span>}
          </li>
        ))}
      </ol>
      <div className="color-actions">
        <button type="button" className={onAgain ? 'btn' : 'btn btn--primary'} onClick={onMenu}>
          {s.toMenu}
        </button>
        {onAgain && (
          <button type="button" className="btn btn--primary" onClick={onAgain}>
            {s.moreProblems(views.length)}
          </button>
        )}
      </div>
    </>
  );
}
