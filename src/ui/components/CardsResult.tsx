import type { CardsField } from '../../domain/cardsField';
import { isLost } from '../../domain/memoryGame';
import { resultKind } from '../../domain/results';
import type { Strings } from '../../i18n/i18n';
import { Celebration } from './Celebration';

interface CardsResultProps {
  field: CardsField;
  /** Лучшее число ходов уровня до этой игры. */
  best: number | null;
  /** Чем отличается следующий уровень. */
  next: string;
  s: Strings;
  onNext: () => void;
  onRetry: () => void;
  onMenu: () => void;
}

/** Окно в конце поля: уровень пройден, побит лучший результат или закончились ходы (design.md «Поздравление»). */
export function CardsResult({ field, best, next, s, onNext, onRetry, onMenu }: CardsResultProps) {
  const { level, game } = field;
  const { moves, found, total } = game;

  if (isLost(game)) {
    return (
      <Celebration
        title={s.outOfMoves}
        lines={[s.foundOf(found, total)]}
        trophy={false}
        balloons={false}
        actionLabel={s.playAgain}
        s={s}
        onAction={onRetry}
        onMenu={onMenu}
      />
    );
  }

  const kind = resultKind(best, moves, 'less');
  const lines = {
    first: [s.winMoves(moves)],
    record: [s.levelMoves(level, moves), s.movesBeaten(best ?? 0, (best ?? 0) - moves)],
    usual: [s.winMoves(moves), s.bestMoves(best ?? 0)],
  }[kind];

  return (
    <Celebration
      title={kind === 'record' ? s.bestResult : s.winTitle(level)}
      lines={[...lines, s.winNext(next)]}
      balloons
      actionLabel={s.nextLevel}
      s={s}
      onAction={onNext}
      onMenu={onMenu}
    />
  );
}
