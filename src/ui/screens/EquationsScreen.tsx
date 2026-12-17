import { type CSSProperties, useState } from 'react';
import { playSound } from '../../audio/sound';
import {
  type EquationGame,
  type EquationOptions,
  newEquationGame,
  nextEquation,
  previousEquation,
  toggleAnswer,
} from '../../domain/equationGame';
import { answerTokens, equationTokens } from '../../domain/equations';
import { textLength } from '../../domain/mathExpr';
import type { Strings } from '../../i18n/i18n';
import { ChevronLeft } from '../components/Icons';
import { MathView } from '../components/MathView';
import { TopBar } from '../components/TopBar';
import { rng } from '../random';

interface EquationsScreenProps {
  s: Strings;
  soundOn: boolean;
  options: EquationOptions;
  onBack: () => void;
  /** Начальное состояние — для тестов отрисовки; в приложении — новая игра. */
  initialGame?: EquationGame;
}

/** Игра «Уравнения» (design.md «Игра „Уравнения“»). Правила — src/domain/equationGame.ts. */
export function EquationsScreen({ s, soundOn, options, onBack, initialGame }: EquationsScreenProps) {
  const [game, setGame] = useState(() => initialGame ?? newEquationGame(options, rng));
  const equation = equationTokens(game.equation);

  const change = (next: EquationGame) => {
    setGame(next);
    if (soundOn) playSound('flip');
  };

  return (
    <main className="screen screen--game">
      <TopBar
        title={s.modeEquations}
        subtitle={s.equationStats(s.equationLevels[options.equationLevel], game.number)}
        left={
          <button type="button" className="icon-btn" aria-label={s.back} onClick={onBack}>
            <ChevronLeft />
          </button>
        }
      />
      <div className="panel equation-card">
        <p className="equation" style={{ '--len': Math.ceil(textLength(equation)) } as CSSProperties} aria-live="polite">
          <MathView tokens={equation} s={s} />
        </p>
        <div className="equation-answer" aria-live="polite">
          {game.revealed &&
            answerTokens(game.equation.roots).map((answer, i) => (
              <span key={i}>
                <MathView tokens={answer} s={s} />
              </span>
            ))}
        </div>
        {game.past.length > 0 && (
          <button
            type="button"
            className="badge badge--action equation-card__previous"
            onClick={() => change(previousEquation(game))}
          >
            {s.previousEquation}
          </button>
        )}
        {game.revealed && (
          <button
            type="button"
            className="badge badge--action equation-card__hide"
            onClick={() => change(toggleAnswer(game))}
          >
            {s.hideAnswer}
          </button>
        )}
      </div>
      <div className="color-actions">
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => change(game.revealed ? nextEquation(game, options, rng) : toggleAnswer(game))}
        >
          {game.revealed ? s.nextEquation : s.showAnswer}
        </button>
      </div>
    </main>
  );
}
