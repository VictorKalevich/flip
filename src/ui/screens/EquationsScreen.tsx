import { useState } from 'react';
import { playSound } from '../../audio/sound';
import {
  type EquationGame,
  type EquationOptions,
  addThinking,
  isLast,
  newEquationGame,
  nextEquation,
  previousEquation,
  seriesViews,
  toggleAnswer,
} from '../../domain/equationGame';
import { type EquationType, answersOf } from '../../domain/equations';
import type { Rng } from '../../domain/rng';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';
import { EquationSteps } from '../components/EquationSteps';
import { EquationText } from '../components/EquationText';
import { ChevronLeft } from '../components/Icons';
import { MathView } from '../components/MathView';
import { SeriesSummary } from '../components/SeriesSummary';
import { TopBar } from '../components/TopBar';
import { rng } from '../random';
import { useTicker } from '../useTicker';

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
  /** Задание дня: серия одна, в итоге — эта строка, задачи — из своей случайности. */
  once?: { note: string; random: Rng };
  /** Начальное состояние — задание дня; иначе новая игра. */
  initialGame?: EquationGame;
}

/** Игра «Уравнения» (design.md «Игра „Уравнения“»). Правила — src/domain/equationGame.ts. */
export function EquationsScreen({ s, soundOn, options, timed, onSolved, onBack, onMenu, once, initialGame }: EquationsScreenProps) {
  const [game, setGame] = useState(() => initialGame ?? newEquationGame(options, rng));
  const [explained, setExplained] = useState(false);
  const [finished, setFinished] = useState(false);
  const { equation, number, total, revealed } = game;

  useTicker(timed && !finished && !game.counted, (ms) => setGame((g) => addThinking(g, ms)));

  const change = (next: EquationGame) => {
    setGame(next);
    setExplained(false);
    if (soundOn) playSound('flip');
  };

  const reveal = () => {
    if (!game.counted) onSolved(equation.type, timed ? Math.floor(game.elapsedMs / 1000) : null);
    change(toggleAnswer(game));
  };

  const again = () => {
    setFinished(false);
    change(newEquationGame(options, rng));
  };

  const level = s.equationLevels[options.equationLevel];
  const place = total === null ? s.equationStats(level, number) : s.seriesStats(level, number, total);
  const last = isLast(game);

  return (
    <main className="screen screen--game">
      <TopBar
        title={finished ? s.summary : s.modeEquations}
        subtitle={finished ? level : timed ? s.withTime(place, clock(Math.floor(game.elapsedMs / 1000))) : place}
        left={
          <button type="button" className="icon-btn" aria-label={s.back} onClick={onBack}>
            <ChevronLeft />
          </button>
        }
      />
      {finished ? (
        <SeriesSummary
          views={seriesViews(game)}
          timed={timed}
          note={once?.note}
          s={s}
          onAgain={once ? undefined : again}
          onMenu={onMenu}
        />
      ) : (
        <>
          <div className="panel equation-card">
            <div className={explained ? 'equation-content equation-content--explained' : 'equation-content'}>
              <EquationText equation={equation} s={s} />
              <div className="equation-answer" aria-live="polite">
                {revealed &&
                  answersOf(equation).map((answer, i) => (
                    <span key={i}>
                      <MathView tokens={answer} s={s} />
                    </span>
                  ))}
              </div>
              {revealed && explained && <EquationSteps steps={equation.steps} s={s} />}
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
            {revealed && (
              <>
                <button type="button" className="badge badge--action equation-card__hide" onClick={reveal}>
                  {s.hideAnswer}
                </button>
                <button
                  type="button"
                  className="badge badge--action equation-card__explain"
                  aria-expanded={explained}
                  onClick={() => setExplained(!explained)}
                >
                  {explained ? s.hideExplanation : s.explain}
                </button>
              </>
            )}
          </div>
          <div className="color-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                if (!revealed) reveal();
                else if (last) setFinished(true);
                else change(nextEquation(game, options, once?.random ?? rng));
              }}
            >
              {revealed ? (last ? s.summary : s.nextEquation) : s.showAnswer}
            </button>
          </div>
        </>
      )}
    </main>
  );
}
