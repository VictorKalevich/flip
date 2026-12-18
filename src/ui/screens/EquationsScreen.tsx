import { type EquationGame, type EquationOptions, equationSource } from '../../domain/equationGame';
import { type EquationType, answersOf } from '../../domain/equations';
import type { Strings } from '../../i18n/i18n';
import { EquationRow } from '../components/EquationRow';
import { EquationSteps } from '../components/EquationSteps';
import { EquationText } from '../components/EquationText';
import { MathView } from '../components/MathView';
import { TaskScreen } from '../components/TaskScreen';

interface EquationsScreenProps {
  s: Strings;
  soundOn: boolean;
  options: EquationOptions;
  /** Показывать и запоминать время (015 FR-004). */
  timed: boolean;
  /** Показан ответ новой задачи; seconds — если на время. */
  onSolved: (type: EquationType, seconds: number | null) => void;
  onBack: () => void;
  onMenu: () => void;
  /** Начальное состояние — для тестов отрисовки; в приложении — новая игра. */
  initialGame?: EquationGame;
}

/** Игра «Уравнения» (design.md «Игра „Уравнения“»). Правила — src/domain/equationGame.ts. */
export function EquationsScreen({ s, options, onSolved, ...screen }: EquationsScreenProps) {
  return (
    <TaskScreen
      {...screen}
      s={s}
      title={s.modeEquations}
      level={options.equationLevel}
      nextLabel={s.nextEquation}
      source={equationSource(options)}
      onSolved={({ type }, seconds) => onSolved(type, seconds)}
      renderTask={(equation, { revealed, explained }) => (
        <>
          <EquationText equation={equation} s={s} />
          <div className="equation-answer" aria-live="polite">
            {revealed &&
              answersOf(equation).map((answer, i) => (
                <span key={i}>
                  <MathView tokens={answer} s={s} />
                </span>
              ))}
          </div>
          {explained && <EquationSteps steps={equation.steps} s={s} />}
        </>
      )}
      renderRow={(equation) => <EquationRow equation={equation} s={s} />}
    />
  );
}
