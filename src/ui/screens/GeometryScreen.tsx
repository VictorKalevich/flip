import { type GeometryGame, type GeometryOptions, geometrySource } from '../../domain/geometry/geometryGame';
import type { PlaneTopic } from '../../domain/geometry/problem';
import type { Strings } from '../../i18n/i18n';
import { GeometryFigure } from '../components/GeometryFigure';
import { ProblemAnswer, ProblemRow, ProblemSteps, ProblemText } from '../components/ProblemText';
import { TaskScreen } from '../components/TaskScreen';

interface GeometryScreenProps {
  s: Strings;
  soundOn: boolean;
  options: GeometryOptions;
  timed: boolean;
  /** Показан ответ новой задачи; seconds — если на время. */
  onSolved: (topic: PlaneTopic, seconds: number | null) => void;
  onBack: () => void;
  onMenu: () => void;
  /** Начальное состояние — для тестов отрисовки; в приложении — новая игра. */
  initialGame?: GeometryGame;
}

/** Игра «Геометрия» (design.md «Игра „Геометрия“»). Задачи — src/domain/geometry. */
export function GeometryScreen({ s, options, onSolved, ...screen }: GeometryScreenProps) {
  return (
    <TaskScreen
      {...screen}
      s={s}
      fill
      title={s.geometry.mode}
      level={options.geometryLevel}
      nextLabel={s.geometry.next}
      source={geometrySource(options)}
      onSolved={({ topic }, seconds) => onSolved(topic, seconds)}
      renderTask={(problem, { revealed, explained }) => (
        <div className="problem">
          <ProblemText problem={problem} s={s} />
          <GeometryFigure layout={problem.layout} revealed={revealed} explained={explained} s={s} />
          <div className="equation-answer problem__answer" aria-live="polite">
            {revealed && (
              <span>
                <ProblemAnswer problem={problem} s={s} />
              </span>
            )}
          </div>
          {explained && <ProblemSteps steps={problem.steps} s={s} />}
        </div>
      )}
      renderRow={(problem) => <ProblemRow problem={problem} s={s} />}
    />
  );
}
