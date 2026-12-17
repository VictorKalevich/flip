import { type SudokuGame, isAssisted } from '../../domain/sudokuGame';
import { resultKind } from '../../domain/sudokuStats';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';
import { Celebration } from './Celebration';

interface SudokuResultProps {
  game: SudokuGame;
  /** Лучшее время уровня до этой игры, с. */
  best: number | null;
  s: Strings;
  onNewGame: () => void;
  onMenu: () => void;
}

/** Окно после решения судоку: рекорд, первый или обычный результат, решение с подсказками (design.md «Игра „Судоку“»). */
export function SudokuResult({ game, best, s, onNewGame, onMenu }: SudokuResultProps) {
  const seconds = Math.floor(game.elapsedMs / 1000);
  const kind = isAssisted(game) ? 'assisted' : resultKind(best, seconds);
  const details = {
    assisted: s.hintsNotCounted,
    first: s.firstResult,
    record: s.bestBeaten(clock(best ?? 0), clock((best ?? 0) - seconds)),
    usual: s.bestTime(clock(best ?? 0)),
  }[kind];

  return (
    <Celebration
      title={kind === 'record' ? s.newBest : s.sudokuSolved}
      lines={[s.levelTime(s.sudokuLevels[game.level], clock(seconds)), details]}
      actionLabel={s.newGame}
      balloons={kind === 'record' || kind === 'first'}
      s={s}
      onAction={onNewGame}
      onMenu={onMenu}
    />
  );
}
