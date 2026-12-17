import { useCallback, useRef, useState } from 'react';
import { isUnfinished, newField } from '../../domain/cardsField';
import {
  DEFAULT_COLOR_COUNT,
  DEFAULT_MEMORIZE_SECONDS,
  DEFAULT_RECALL_SECONDS,
  type RoundOptions,
  newRound,
} from '../../domain/colorMemory';
import { type DailyStart, type DailyTask, dailyRng, dailyTask } from '../../domain/daily';
import { type EquationOptions, SERIES_LENGTH, isLast, newEquationGame, nextEquation, toggleAnswer } from '../../domain/equationGame';
import { EQUATION_TYPES } from '../../domain/equations';
import type { MemoryGame } from '../../domain/memoryGame';
import type { Settings } from '../../domain/settings';
import { newSudokuGame } from '../../domain/sudokuGame';
import { generateSudoku } from '../../domain/sudokuGenerator';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';
import { Celebration } from '../components/Celebration';
import { dailyTitle } from '../dailyTitle';
import { CardsScreen } from './CardsScreen';
import { ColorsScreen } from './ColorsScreen';
import { EquationsScreen } from './EquationsScreen';
import { SudokuScreen } from './SudokuScreen';

interface DailyScreenProps {
  s: Strings;
  settings: Settings;
  day: string;
  /** С чего продолжить. */
  start: DailyStart | null;
  /** Дней подряд — после выполнения уже с этим днём. */
  streak: number;
  /** null — начатое больше не нужно. */
  onProgress: (start: DailyStart | null) => void;
  /** Возвращает, сколько теперь дней подряд. */
  onDone: () => number;
  onExit: () => void;
}

type TaskProps<G extends DailyTask['game']> = DailyScreenProps & { task: Extract<DailyTask, { game: G }> };

/** Задание дня на экране своей игры (design.md «Задание дня», фича 016). */
export function DailyScreen(props: DailyScreenProps) {
  const [task] = useState(() => dailyTask(props.day));
  switch (task.game) {
    case 'sudoku':
      return <DailySudoku {...props} task={task} />;
    case 'cards':
      return <DailyCards {...props} task={task} />;
    case 'colors':
      return <DailyColors {...props} task={task} />;
    case 'equations':
      return <DailyEquations {...props} task={task} />;
  }
}

function DailyDone({ s, details, streak, onExit }: Pick<DailyScreenProps, 's' | 'streak' | 'onExit'> & { details: string }) {
  return (
    <Celebration title={s.dailyDone} lines={[details, s.daysInRow(streak)]} actionLabel={s.toMenu} balloons s={s} onAction={onExit} />
  );
}

function DailySudoku({ s, settings, day, task, start, streak, onProgress, onDone, onExit }: TaskProps<'sudoku'>) {
  const [game] = useState(() => start?.sudoku ?? newSudokuGame(generateSudoku(task.level, dailyRng(day))));
  return (
    <SudokuScreen
      s={s}
      soundOn={settings.sound}
      initialGame={game}
      best={null}
      hintsOn={settings.sudokuHints}
      checkOn={settings.sudokuCheck}
      onSave={(sudoku) => onProgress({ day, sudoku })}
      onFinish={({ revealed }) => (revealed ? onProgress(null) : onDone())}
      result={({ elapsedMs }) => (
        <DailyDone
          s={s}
          details={s.withTime(dailyTitle(s, task), clock(Math.floor(elapsedMs / 1000)))}
          streak={streak}
          onExit={onExit}
        />
      )}
      onBack={onExit}
      onMenu={onExit}
    />
  );
}

function DailyCards({ s, settings, day, task, start, streak, onProgress, onDone, onExit }: TaskProps<'cards'>) {
  const deal = () => newField({ ...task, moveLimit: false }, dailyRng(day));
  const [session, setSession] = useState(() => ({ id: 1, ...(start?.cards ?? deal()) }));

  const change = useCallback(
    (game: MemoryGame) => {
      const next = { ...session, game };
      setSession(next);
      if (isUnfinished(next)) onProgress({ day, cards: next });
    },
    [session, day, onProgress],
  );

  const restart = () => {
    if (!isUnfinished(session) || !window.confirm(s.restartConfirm)) return;
    setSession({ id: session.id + 1, ...deal() });
    onProgress(null);
  };

  return (
    <CardsScreen
      key={session.id}
      session={session}
      s={s}
      lang={settings.lang}
      soundOn={settings.sound}
      best={null}
      next=""
      onGameChange={change}
      onWin={onDone}
      result={<DailyDone s={s} details={dailyTitle(s, task)} streak={streak} onExit={onExit} />}
      onRestart={restart}
      onNext={onExit}
      onBack={onExit}
      onMenu={onExit}
    />
  );
}

const COLORS: RoundOptions = {
  colorCount: DEFAULT_COLOR_COUNT,
  memorizeSeconds: DEFAULT_MEMORIZE_SECONDS,
  recallSeconds: DEFAULT_RECALL_SECONDS,
  extraColors: true,
  uniqueColors: true,
  reverseColors: false,
  repeatColors: false,
};

function DailyColors({ s, settings, day, onDone, onExit }: TaskProps<'colors'>) {
  const [round] = useState(() => newRound(dailyRng(day), Date.now(), COLORS));
  return (
    <ColorsScreen
      s={s}
      soundOn={settings.sound}
      options={COLORS}
      onResult={() => ({ best: null, next: null, note: s.dailyDoneNote(s.daysInRow(onDone())) })}
      once
      initialRound={round}
      onBack={onExit}
      onMenu={onExit}
    />
  );
}

function DailyEquations({ s, settings, day, start, streak, onProgress, onDone, onExit }: TaskProps<'equations'>) {
  const { equationTypes, equationLevel } = settings;
  const options: EquationOptions = {
    equationTypes: equationTypes.length > 0 ? equationTypes : EQUATION_TYPES,
    equationLevel,
    equationSeries: true,
  };
  const solved = useRef(start?.solved ?? 0);
  // Разобранные задачи повторяются с того же зерна; случайность продолжается с того же места.
  const [{ random, game }] = useState(() => {
    const random = dailyRng(day);
    let game = newEquationGame(options, random);
    while (game.number <= solved.current && !isLast(game)) game = nextEquation(toggleAnswer(game), options, random);
    return { random, game };
  });

  return (
    <EquationsScreen
      s={s}
      soundOn={settings.sound}
      options={options}
      timed={false}
      onSolved={() => {
        solved.current += 1;
        if (solved.current >= SERIES_LENGTH) onDone();
        else onProgress({ day, solved: solved.current });
      }}
      once={{ note: s.dailyDoneNote(s.daysInRow(streak)), random }}
      initialGame={game}
      onBack={onExit}
      onMenu={onExit}
    />
  );
}
