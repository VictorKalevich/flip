import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { playSound } from '../../audio/sound';
import { cardSetById, imagesOf } from '../../domain/cardSets';
import type { CardsField } from '../../domain/cardsField';
import { gridForLevel } from '../../domain/levels';
import { type MemoryGame, flip, flipOutcome, hideMismatch, isLost, isMismatchPending, isWon } from '../../domain/memoryGame';
import type { Lang } from '../../domain/settings';
import { MISMATCH_HOLD_MS, WIN_DELAY_MS } from '../../domain/timing';
import type { Strings } from '../../i18n/i18n';
import { Board } from '../components/Board';
import { CardsResult } from '../components/CardsResult';
import { ChevronLeft, Restart } from '../components/Icons';
import { TopBar } from '../components/TopBar';

export interface CardsSession extends CardsField {
  id: number;
}

interface CardsScreenProps {
  session: CardsSession;
  s: Strings;
  lang: Lang;
  soundOn: boolean;
  /** Лучшее число ходов уровня. */
  best: number | null;
  /** Чем отличается следующий уровень. */
  next: string;
  onGameChange: (game: MemoryGame) => void;
  onWin: (moves: number) => void;
  /** Своё окно в конце — у задания дня. */
  result?: ReactNode;
  onRestart: () => void;
  onNext: () => void;
  /** «‹» — на экран режима; «В меню» в поздравлении — на главный (фича 004). */
  onBack: () => void;
  onMenu: () => void;
}

/** Экран игры «Карточки» (design.md «Игра „Карточки“»). Правила — src/domain/memoryGame.ts. */
export function CardsScreen({
  session,
  s,
  lang,
  soundOn,
  best,
  next,
  onGameChange,
  onWin,
  result,
  onRestart,
  onNext,
  onBack,
  onMenu,
}: CardsScreenProps) {
  const { kind, level, cardSet, game } = session;
  const [announce, setAnnounce] = useState({ text: '', n: 0 });
  const [showResult, setShowResult] = useState(false);
  // После победы лучший результат в App уже обновлён, а сравнивать нужно с прежним.
  const [previousBest] = useState(best);

  const say = useCallback((text: string) => setAnnounce((a) => ({ text, n: a.n + 1 })), []);

  const handleFlip = useCallback(
    (index: number) => {
      const flipped = flip(game, index);
      const outcome = flipOutcome(game, flipped);
      if (outcome === 'none') return;
      onGameChange(flipped);
      if (soundOn) playSound(outcome === 'win' ? 'match' : outcome);
      if (outcome === 'match') say(s.announceMatch[kind]);
      if (outcome === 'miss') say(s.announceMiss);
      if (outcome === 'win') onWin(flipped.moves);
    },
    [game, kind, soundOn, s, say, onGameChange, onWin],
  );

  useEffect(() => {
    if (!isMismatchPending(game)) return;
    const t = setTimeout(() => onGameChange(hideMismatch(game)), MISMATCH_HOLD_MS);
    return () => clearTimeout(t);
  }, [game, onGameChange]);

  const won = isWon(game);
  const lost = isLost(game);
  useEffect(() => {
    if (!won && !lost) return;
    const t = setTimeout(
      () => {
        setShowResult(true);
        say(won ? s.winTitle(level) : s.outOfMoves);
        if (won && soundOn) playSound('win');
      },
      won ? WIN_DELAY_MS : MISMATCH_HOLD_MS,
    );
    return () => clearTimeout(t);
  }, [won, lost, level, soundOn, s, say]);

  return (
    <main className="screen screen--game">
      <TopBar
        title={s.levelTitle(level)}
        subtitle={s.gameStats(game.moves, game.moveLimit, s.matchKinds[kind], game.found, game.total)}
        left={
          <button type="button" className="icon-btn" aria-label={s.back} onClick={onBack}>
            <ChevronLeft />
          </button>
        }
        right={
          <button type="button" className="icon-btn" aria-label={s.restart} onClick={onRestart}>
            <Restart />
          </button>
        }
      />
      <Board
        grid={gridForLevel(kind, level)}
        game={game}
        images={imagesOf(cardSet, lang).images}
        text={cardSetById(cardSet).text}
        s={s}
        onFlip={handleFlip}
      />
      <p className="sr-only" role="status" aria-live="polite">
        {announce.text}
        {announce.n % 2 ? ' ' : ''}
      </p>
      {showResult &&
        (result ?? (
          <CardsResult field={session} best={previousBest} next={next} s={s} onNext={onNext} onRetry={onRestart} onMenu={onMenu} />
        ))}
    </main>
  );
}
