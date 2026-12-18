import { type ReactNode, useState } from 'react';
import { playSound } from '../../audio/sound';
import type { TaskLevel } from '../../domain/taskGame';
import {
  type TaskGame,
  type TaskSource,
  addThinking,
  isLast,
  newTaskGame,
  nextTask,
  previousTask,
  seriesViews,
  toggleAnswer,
} from '../../domain/taskGame';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';
import { rng } from '../random';
import { useTicker } from '../useTicker';
import { ChevronLeft } from './Icons';
import { SeriesSummary } from './SeriesSummary';
import { TopBar } from './TopBar';

export interface TaskScreenProps<T> {
  s: Strings;
  title: string;
  level: TaskLevel;
  /** Кнопка после показанного ответа: «Следующее», «Следующая». */
  nextLabel: string;
  soundOn: boolean;
  source: TaskSource<T>;
  /** Показывать и запоминать время (015 FR-004). */
  timed: boolean;
  /** Условие, ответ и разбор. */
  renderTask: (task: T, state: { revealed: boolean; explained: boolean }) => ReactNode;
  /** Задача с ответом — строкой итога серии. */
  renderRow: (task: T) => ReactNode;
  /** Показан ответ новой задачи; seconds — если на время. */
  onSolved: (task: T, seconds: number | null) => void;
  onBack: () => void;
  onMenu: () => void;
  /** Начальное состояние — для тестов отрисовки; в приложении — новая игра. */
  initialGame?: TaskGame<T>;
  /** Задача занимает всю карточку: чертёж ужимается под высоту экрана. */
  fill?: boolean;
}

/** Экран игры с задачами — «Уравнения» и «Геометрия» (design.md «Игра „Уравнения“»). Правила — src/domain/taskGame.ts. */
export function TaskScreen<T>({
  s,
  title,
  level,
  nextLabel,
  soundOn,
  source,
  timed,
  renderTask,
  renderRow,
  onSolved,
  onBack,
  onMenu,
  initialGame,
  fill = false,
}: TaskScreenProps<T>) {
  const [game, setGame] = useState(() => initialGame ?? newTaskGame(source, rng));
  const [explained, setExplained] = useState(false);
  const [finished, setFinished] = useState(false);
  const { task, number, total, revealed } = game;

  useTicker(timed && !finished && !game.counted, (ms) => setGame((g) => addThinking(g, ms)));

  const change = (next: TaskGame<T>) => {
    setGame(next);
    setExplained(false);
    if (soundOn) playSound('flip');
  };

  const reveal = () => {
    if (!game.counted) onSolved(task, timed ? Math.floor(game.elapsedMs / 1000) : null);
    change(toggleAnswer(game));
  };

  const again = () => {
    setFinished(false);
    change(newTaskGame(source, rng));
  };

  const levelName = s.equationLevels[level];
  const place = total === null ? s.equationStats(levelName, number) : s.seriesStats(levelName, number, total);
  const last = isLast(game);

  return (
    <main className="screen screen--game">
      <TopBar
        title={finished ? s.summary : title}
        subtitle={finished ? levelName : timed ? s.withTime(place, clock(Math.floor(game.elapsedMs / 1000))) : place}
        left={
          <button type="button" className="icon-btn" aria-label={s.back} onClick={onBack}>
            <ChevronLeft />
          </button>
        }
      />
      {finished ? (
        <SeriesSummary views={seriesViews(game)} timed={timed} renderRow={renderRow} s={s} onAgain={again} onMenu={onMenu} />
      ) : (
        <>
          <div className="panel equation-card">
            <div
              className={['equation-content', fill && 'equation-content--fill', explained && 'equation-content--explained'].filter(Boolean).join(' ')}
            >
              {renderTask(task, { revealed, explained: revealed && explained })}
            </div>
            {game.past.length > 0 && (
              <button type="button" className="badge badge--action equation-card__previous" onClick={() => change(previousTask(game))}>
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
                else change(nextTask(game, source, rng));
              }}
            >
              {revealed ? (last ? s.summary : nextLabel) : s.showAnswer}
            </button>
          </div>
        </>
      )}
    </main>
  );
}
