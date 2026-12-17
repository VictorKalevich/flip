import { useCallback, useEffect, useRef, useState } from 'react';
import { type SoundName, playSound } from '../../audio/sound';
import {
  type SudokuGame,
  addTime,
  clearNotes,
  digitsLeft,
  enterDigit,
  eraseCell,
  errorCells,
  fillNotes,
  hasNotes,
  hintCell,
  isFinished,
  isSolved,
  openHint,
  revealAnswer,
  toggleNote,
  undo,
  usesAutoNotes,
} from '../../domain/sudokuGame';
import { colOf, rowOf } from '../../domain/sudokuGrid';
import { WIN_DELAY_MS } from '../../domain/timing';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';
import { Backspace, Bulb, ChevronLeft, Eye, NotesGrid, NotesGridOff, Pencil, Undo } from '../components/Icons';
import { SudokuBoard } from '../components/SudokuBoard';
import { SudokuResult } from '../components/SudokuResult';
import { TopBar } from '../components/TopBar';

interface SudokuScreenProps {
  s: Strings;
  soundOn: boolean;
  initialGame: SudokuGame;
  /** Лучшее время уровня, с. */
  best: number | null;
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
export function SudokuScreen({ s, soundOn, initialGame, best, onSave, onFinish, onNewGame, onBack, onMenu }: SudokuScreenProps) {
  const [game, setGame] = useState(initialGame);
  const [selected, setSelected] = useState<number | null>(null);
  const [noting, setNoting] = useState(false);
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

  useEffect(() => {
    if (finished) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      if (!document.hidden) update(addTime(latest.current, Math.min(now - last, MAX_TICK_MS)));
      last = now;
    }, TICK_MS);
    return () => clearInterval(id);
  }, [finished, update]);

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

  const enter = (digit: number) => {
    if (selected === null) return;
    if (noting) {
      act(toggleNote(latest.current, selected, digit));
      return;
    }
    const next = enterDigit(latest.current, selected, digit);
    const wrong = next !== latest.current && errorCells(next)[selected] === true;
    act(next, wrong ? 'miss' : 'flip');
    if (wrong) say(describe(selected, s.cellError(digit)));
  };

  const hint = () => {
    if (!window.confirm(game.hinted.length > 0 ? s.nextHintConfirm : s.hintConfirm)) return;
    const cell = hintCell(latest.current, selected);
    act(openHint(latest.current, cell));
    setSelected(cell);
    say(describe(cell, s.cellHelp(game.solution[cell]!)));
  };

  const answer = () => {
    if (window.confirm(s.answerConfirm)) act(revealAnswer(latest.current));
  };

  const leave = () => {
    if (!finished) onSave(latest.current);
    onBack();
  };

  const subtitle = game.revealed
    ? s.levelWithAnswer(level)
    : game.hinted.length > 0
      ? s.levelWithHints(level)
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
      />
      <div className="sudoku-body">
        <SudokuBoard game={game} selected={selected} s={s} onSelect={setSelected} />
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
            <div className="tools">
              <button
                type="button"
                className="tool"
                disabled={game.history.length === 0 || finished}
                onClick={() => act(undo(latest.current))}
              >
                <Undo />
                <span>{s.undo}</span>
              </button>
              <button type="button" className="tool" aria-pressed={noting} onClick={() => setNoting(!noting)}>
                <Pencil />
                <span>{s.notes}</span>
              </button>
              {usesAutoNotes(game.level) &&
                (hasNotes(game) ? (
                  <button
                    type="button"
                    className="tool"
                    aria-label={s.clearAllNotes}
                    onClick={() => act(clearNotes(latest.current))}
                  >
                    <NotesGridOff />
                    <span>{s.clearNotes}</span>
                  </button>
                ) : (
                  <button type="button" className="tool" onClick={() => act(fillNotes(latest.current))}>
                    <NotesGrid />
                    <span>{s.fillNotes}</span>
                  </button>
                ))}
              <button type="button" className="tool" disabled={finished} onClick={hint}>
                <Bulb />
                <span>{s.hint}</span>
              </button>
              <button type="button" className="tool" disabled={finished} aria-label={s.showAnswer} onClick={answer}>
                <Eye />
                <span>{s.answer}</span>
              </button>
            </div>
            <div className={noting ? 'keypad keypad--notes' : 'keypad'}>
              {digitsLeft(game).map((left, i) => (
                <button
                  key={i}
                  type="button"
                  className="key"
                  disabled={left === 0}
                  aria-label={s.digitKey(i + 1, left)}
                  onClick={() => enter(i + 1)}
                >
                  <span className="key__digit">{i + 1}</span>
                  <span className="key__left">{left}</span>
                </button>
              ))}
              <button
                type="button"
                className="key"
                aria-label={s.erase}
                onClick={() => selected !== null && act(eraseCell(latest.current, selected))}
              >
                <Backspace />
              </button>
            </div>
          </div>
        )}
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {announce.text}
        {announce.n % 2 ? ' ' : ''}
      </p>
      {showResult && <SudokuResult game={game} best={previousBest} s={s} onNewGame={onNewGame} onMenu={onMenu} />}
    </main>
  );
}
