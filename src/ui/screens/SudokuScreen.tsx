import { useCallback, useEffect, useRef, useState } from 'react';
import { type SoundName, playSound } from '../../audio/sound';
import {
  type SudokuGame,
  addTime,
  canFillNotes,
  canReturn,
  clearColors,
  clearNotes,
  enterDigit,
  eraseCell,
  errorCells,
  fillNotes,
  fork,
  hasNotes,
  isFinished,
  isSolved,
  openHint,
  redo,
  returnToFork,
  revealAnswer,
  setColor,
  toggleNote,
  undo,
  usesExtraTools,
  withHelp,
  wrongCells,
} from '../../domain/sudokuGame';
import { type Digits, colOf, rowOf } from '../../domain/sudokuGrid';
import { type Hint, findHint } from '../../domain/sudokuHints';
import { WIN_DELAY_MS } from '../../domain/timing';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';
import {
  Bulb,
  Check,
  ChevronLeft,
  Eye,
  Fork,
  ForkBack,
  Marks,
  NotesGrid,
  NotesGridOff,
  Pause,
  Pencil,
  Redo,
  SudokuIcon,
  Undo,
} from '../components/Icons';
import { SudokuBoard } from '../components/SudokuBoard';
import { SudokuHint, hintText } from '../components/SudokuHint';
import { type InputMode, SudokuKeypad } from '../components/SudokuKeypad';
import { SudokuResult } from '../components/SudokuResult';
import { SudokuTools, type Tool } from '../components/SudokuTools';
import { TopBar } from '../components/TopBar';
import { keyAction, moveCell } from '../sudokuKeys';

interface SudokuScreenProps {
  s: Strings;
  soundOn: boolean;
  initialGame: SudokuGame;
  /** Лучшее время уровня, с. */
  best: number | null;
  /** Кнопки «Подсказка» и «Проверить» — по настройкам режима (014 FR-007). */
  hintsOn: boolean;
  checkOn: boolean;
  /** Незаконченная игра изменилась или экран закрывается. */
  onSave: (game: SudokuGame) => void;
  /** Решено или показан ответ. */
  onFinish: (game: SudokuGame) => void;
  onNewGame: () => void;
  onBack: () => void;
  onMenu: () => void;
}

const TICK_MS = 250;
/** Больший промежуток между тиками — телефон спал или открыт системный диалог: это не время игры. */
const MAX_TICK_MS = 1000;

/** Игра «Судоку» (design.md «Игра „Судоку“»). Правила — src/domain/sudokuGame.ts. */
export function SudokuScreen({
  s,
  soundOn,
  initialGame,
  best,
  hintsOn,
  checkOn,
  onSave,
  onFinish,
  onNewGame,
  onBack,
  onMenu,
}: SudokuScreenProps) {
  const [game, setGame] = useState(initialGame);
  const [selected, setSelected] = useState<number | null>(null);
  /** Выделенная цифра, когда клетка не выбрана. */
  const [digit, setDigit] = useState<number | null>(null);
  const [mode, setMode] = useState<InputMode>('digit');
  const [paused, setPaused] = useState(false);
  const [hint, setHint] = useState<{ hint: Hint; step: number } | null>(null);
  /** Цифры, которые проверяли: отметки действуют до следующего хода. */
  const [checked, setChecked] = useState<{ values: Digits; wrong: readonly boolean[] } | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [announce, setAnnounce] = useState({ text: '', n: 0 });
  // После решения рекорд в App уже обновлён, а сравнивать нужно с прежним.
  const [previousBest] = useState(best);
  // Тики и нажатия идут вперемешку: ход применяется к последнему состоянию, а не к отрисованному.
  const latest = useRef(initialGame);

  const say = useCallback((text: string) => setAnnounce((a) => ({ text, n: a.n + 1 })), []);
  const update = useCallback((next: SudokuGame) => {
    latest.current = next;
    setGame(next);
  }, []);

  const finished = isFinished(game);
  const solved = isSolved(game);
  const level = s.sudokuLevels[game.level];
  const wrong = checked?.values === game.values ? checked.wrong : null;

  useEffect(() => {
    if (finished || paused) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      if (!document.hidden) update(addTime(latest.current, Math.min(now - last, MAX_TICK_MS)));
      last = now;
    }, TICK_MS);
    return () => clearInterval(id);
  }, [finished, paused, update]);

  // iOS может выгрузить свёрнутое приложение без предупреждения.
  useEffect(() => {
    if (finished) return;
    const saveHidden = () => {
      if (document.hidden) onSave(latest.current);
    };
    document.addEventListener('visibilitychange', saveHidden);
    return () => document.removeEventListener('visibilitychange', saveHidden);
  }, [finished, onSave]);

  useEffect(() => {
    if (!solved) return;
    const t = setTimeout(() => {
      setShowResult(true);
      say(s.sudokuSolved);
      if (soundOn) playSound('win');
    }, WIN_DELAY_MS);
    return () => clearTimeout(t);
  }, [solved, soundOn, s, say]);

  const act = (next: SudokuGame, sound: SoundName = 'flip') => {
    if (next === latest.current) return;
    update(next);
    if (soundOn) playSound(sound);
    if (isFinished(next)) onFinish(next);
    else onSave(next);
  };

  const describe = (cell: number, content: string) => s.cellAt(rowOf(cell) + 1, colOf(cell) + 1, content);

  const select = useCallback((cell: number) => {
    setSelected((previous) => (previous === cell ? null : cell));
    setDigit(null);
  }, []);

  const enter = (value: number, asNote: boolean) => {
    if (selected === null) {
      setDigit(digit === value ? null : value);
      return;
    }
    if (asNote) {
      act(toggleNote(latest.current, selected, value));
      return;
    }
    const next = enterDigit(latest.current, selected, value);
    const mistake = next !== latest.current && errorCells(next)[selected] === true;
    act(next, mistake ? 'miss' : 'flip');
    if (mistake) say(describe(selected, s.cellError(value)));
  };

  const erase = () => {
    if (selected !== null) act(mode === 'color' ? setColor(latest.current, selected, 0) : eraseCell(latest.current, selected));
  };

  const toggleMode = (next: InputMode) => setMode(mode === next ? 'digit' : next);

  /** Первая помощь за игру — с подтверждением: дальше она уже не в зачёт. */
  const takeHelp = (help: 'check' | 'hint', question: string): boolean => {
    if (latest.current.help === null && !window.confirm(question)) return false;
    const helped = withHelp(latest.current, help);
    if (helped !== latest.current) {
      update(helped);
      onSave(helped);
    }
    return true;
  };

  const showStep = (next: Hint, step: number) => {
    setHint({ hint: next, step });
    const { title, text } = hintText(next, step, s);
    say(`${title}. ${text}`);
  };

  const askHint = () => {
    if (!takeHelp('hint', s.hintConfirm)) return;
    const found = findHint(latest.current, selected);
    // Без шагов поле само клетку не отметит.
    if (found.steps.length === 0) setSelected(found.cell);
    showStep(found, 0);
  };

  const placeHint = () => {
    if (!hint) return;
    const { cell, digit: right } = hint.hint;
    setHint(null);
    setSelected(cell);
    act(openHint(latest.current, cell));
    say(describe(cell, s.cellHelp(right)));
  };

  /** Закрыли на последнем шаге — клетка выбрана: цифру можно поставить самому. */
  const closeHint = () => {
    if (hint && hint.step >= hint.hint.steps.length - 1) setSelected(hint.hint.cell);
    setHint(null);
  };

  const checkErrors = () => {
    if (!takeHelp('check', s.checkConfirm)) return;
    const { values } = latest.current;
    const cells = wrongCells(latest.current);
    const count = cells.filter(Boolean).length;
    setChecked({ values, wrong: cells });
    say(count === 0 ? s.noErrors : s.errorsFound(count));
    if (soundOn && count > 0) playSound('miss');
  };

  const answer = () => {
    if (window.confirm(s.answerConfirm)) act(revealAnswer(latest.current));
  };

  const pause = (on: boolean) => {
    if (on) onSave(latest.current);
    setPaused(on);
  };

  const leave = () => {
    if (!finished) onSave(latest.current);
    onBack();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const action = keyAction(event);
    if (!action || finished) return;
    event.preventDefault();
    if (action.type === 'pause') return pause(!paused);
    if (paused) return action.type === 'escape' ? pause(false) : undefined;
    if (hint) return action.type === 'escape' ? closeHint() : undefined;
    switch (action.type) {
      case 'move':
        setDigit(null);
        return setSelected(moveCell(selected, action.by));
      case 'digit':
        return enter(action.digit, action.note || mode === 'note');
      case 'erase':
        return erase();
      case 'undo':
        return act(undo(latest.current));
      case 'redo':
        return act(redo(latest.current));
      case 'notes':
        return toggleMode('note');
      case 'escape':
        setDigit(null);
        return setSelected(null);
    }
  };
  // Подписка одна, а обработчик — последний: он видит текущее состояние.
  const keyHandler = useRef(onKeyDown);
  useEffect(() => {
    keyHandler.current = onKeyDown;
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => keyHandler.current(event);
    document.addEventListener('keydown', listen);
    return () => document.removeEventListener('keydown', listen);
  }, []);

  const extra = usesExtraTools(game.level);
  const fillable = canFillNotes(game) || !hasNotes(game);
  const edit: Tool[] = [
    {
      label: s.undo,
      icon: <Undo />,
      disabled: finished || game.history.length === 0,
      onClick: () => act(undo(latest.current)),
    },
    {
      label: s.redo,
      icon: <Redo />,
      disabled: finished || game.future.length === 0,
      onClick: () => act(redo(latest.current)),
    },
    { label: s.notes, icon: <Pencil />, pressed: mode === 'note', onClick: () => toggleMode('note') },
    ...(extra
      ? [
          fillable
            ? { label: s.fillNotes, icon: <NotesGrid />, onClick: () => act(fillNotes(latest.current)) }
            : {
                label: s.clearNotes,
                ariaLabel: s.clearAllNotes,
                icon: <NotesGridOff />,
                onClick: () => act(clearNotes(latest.current)),
              },
          { label: s.marks, icon: <Marks />, pressed: mode === 'color', onClick: () => toggleMode('color') },
        ]
      : []),
  ];
  const other: Tool[] = [
    ...(extra
      ? [
          { label: s.fork, icon: <Fork />, disabled: finished, onClick: () => act(fork(latest.current)) },
          {
            label: s.returnBack,
            ariaLabel: s.returnToFork,
            icon: <ForkBack />,
            disabled: !canReturn(game),
            onClick: () => act(returnToFork(latest.current)),
          },
        ]
      : []),
    // На «Лёгком» ошибки видны сразу.
    ...(checkOn && game.level !== 'easy' ? [{ label: s.check, icon: <Check />, disabled: finished, onClick: checkErrors }] : []),
    ...(hintsOn ? [{ label: s.hint, icon: <Bulb />, disabled: finished, onClick: askHint }] : []),
    { label: s.answer, ariaLabel: s.showAnswer, icon: <Eye />, disabled: finished, onClick: answer },
  ];

  const errorCount = wrong?.filter(Boolean).length ?? 0;
  const subtitle = game.revealed
    ? s.levelWithAnswer(level)
    : wrong
      ? errorCount === 0
        ? s.noErrors
        : s.errorsFound(errorCount)
      : game.help === 'hint'
        ? s.levelWithHints(level)
        : game.help === 'check'
          ? s.levelWithCheck(level)
          : previousBest === null
            ? level
            : s.levelWithBest(level, clock(previousBest));

  return (
    <main className="screen screen--game screen--sudoku">
      <TopBar
        title={clock(Math.floor(game.elapsedMs / 1000))}
        subtitle={subtitle}
        left={
          <button type="button" className="icon-btn" aria-label={s.back} onClick={leave}>
            <ChevronLeft />
          </button>
        }
        right={
          !finished &&
          !paused && (
            <button type="button" className="icon-btn" aria-label={s.pause} onClick={() => pause(true)}>
              <Pause />
            </button>
          )
        }
      />
      {paused ? (
        <>
          <div className="mode-hero waiting" role="status">
            <span className="mode-hero__icon">
              <SudokuIcon />
            </span>
            <p className="mode-hero__text">{s.pause}</p>
          </div>
          <button type="button" className="btn btn--primary" onClick={() => pause(false)}>
            {s.resume}
          </button>
        </>
      ) : (
        <div className="sudoku-body">
          <SudokuBoard
            game={game}
            selected={selected}
            digit={digit}
            wrong={wrong}
            hint={hint ? (hint.hint.steps[hint.step] ?? null) : null}
            s={s}
            onSelect={select}
          />
          {game.revealed ? (
            <div className="color-actions">
              <button type="button" className="btn" onClick={onMenu}>
                {s.toMenu}
              </button>
              <button type="button" className="btn btn--primary" onClick={onNewGame}>
                {s.newGame}
              </button>
            </div>
          ) : (
            <div className="sudoku-controls">
              <div className={hint ? 'sudoku-input sudoku-input--covered' : 'sudoku-input'} inert={hint !== null}>
                <SudokuTools edit={edit} other={other} />
                <SudokuKeypad
                  game={game}
                  mode={mode}
                  selected={selected !== null}
                  digit={digit}
                  s={s}
                  onDigit={(value) => enter(value, mode === 'note')}
                  onColor={(color) => selected !== null && act(setColor(latest.current, selected, color))}
                  onErase={erase}
                  onClearColors={() => act(clearColors(latest.current))}
                />
              </div>
              {hint && (
                <SudokuHint
                  hint={hint.hint}
                  step={hint.step}
                  s={s}
                  onStep={(step) => showStep(hint.hint, step)}
                  onPlace={placeHint}
                  onClose={closeHint}
                />
              )}
            </div>
          )}
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {announce.text}
        {announce.n % 2 ? ' ' : ''}
      </p>
      {showResult && <SudokuResult game={game} best={previousBest} s={s} onNewGame={onNewGame} onMenu={onMenu} />}
    </main>
  );
}
