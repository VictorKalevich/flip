import type { ReactNode } from 'react';
import type { TaskView } from '../../domain/taskGame';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';

interface SeriesSummaryProps<T> {
  views: ReadonlyArray<TaskView<T>>;
  timed: boolean;
  renderRow: (task: T) => ReactNode;
  s: Strings;
  onAgain: () => void;
  onMenu: () => void;
}

const seconds = (ms: number) => Math.floor(ms / 1000);

/** Итог серии: все задачи с ответами, время (design.md «Игра „Уравнения“», фича 015). */
export function SeriesSummary<T>({ views, timed, renderRow, s, onAgain, onMenu }: SeriesSummaryProps<T>) {
  const total = views.reduce((ms, { elapsedMs }) => ms + elapsedMs, 0);
  const problems = s.problems(views.length);
  return (
    <>
      <p className="series__total">
        {timed ? s.summaryTime(problems, clock(seconds(total)), clock(seconds(total / views.length))) : problems}
      </p>
      <ol className="panel settings series">
        {views.map(({ task, number, elapsedMs }) => (
          <li key={number} className="row">
            <span className="series__n">{number}</span>
            <div className="series__math">{renderRow(task)}</div>
            {timed && <span className="series__time">{clock(seconds(elapsedMs))}</span>}
          </li>
        ))}
      </ol>
      <div className="color-actions">
        <button type="button" className="btn" onClick={onMenu}>
          {s.toMenu}
        </button>
        <button type="button" className="btn btn--primary" onClick={onAgain}>
          {s.moreProblems(views.length)}
        </button>
      </div>
    </>
  );
}
