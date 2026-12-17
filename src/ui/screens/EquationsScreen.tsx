import { type CSSProperties, useState } from 'react';
import { playSound } from '../../audio/sound';
import { type EquationGame, type EquationOptions, newEquationGame, nextEquation, toggleAnswer } from '../../domain/equationGame';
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
      <div className="panel equation-card" aria-live="polite">
        <p key={game.number} className="equation" style={{ '--len': Math.ceil(textLength(equation)) } as CSSProperties}>
          <MathView tokens={equation} s={s} />
        </p>
        <div className="equation-answer">
          {game.revealed &&
            answerTokens(game.equation.roots).map((answer, i) => (
              <span key={i}>
                <MathView tokens={answer} s={s} />
              </span>
            ))}
        </div>
      </div>
      <div className="equation-actions">
        <button
          type="button"
          className={game.revealed ? 'btn' : 'btn btn--primary'}
          onClick={() => change(toggleAnswer(game))}
        >
          {game.revealed ? s.hideAnswer : s.showAnswer}
        </button>
        <button
          type="button"
          className={game.revealed ? 'btn btn--primary' : 'btn'}
          onClick={() => change(nextEquation(game, options, rng))}
        >
          {s.nextEquation}
        </button>
      </div>
    </main>
  );
}
