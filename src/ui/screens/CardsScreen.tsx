import { useCallback, useEffect, useState } from 'react';
import { playSound } from '../../audio/sound';
import { type CardSetId, cardSetById } from '../../domain/cardSets';
import { gridForLevel } from '../../domain/levels';
import { type MemoryGame, flip, flipOutcome, hideMismatch, isMismatchPending, isWon } from '../../domain/memoryGame';
import { MISMATCH_HOLD_MS, WIN_DELAY_MS } from '../../domain/timing';
import type { Strings } from '../../i18n/i18n';
import { Board } from '../components/Board';
import { Celebration } from '../components/Celebration';
import { ChevronLeft, Restart } from '../components/Icons';
import { TopBar } from '../components/TopBar';

export interface CardsSession {
  id: number;
  level: number;
  cardSet: CardSetId;
  game: MemoryGame;
}

interface CardsScreenProps {
  session: CardsSession;
  s: Strings;
  soundOn: boolean;
  onGameChange: (game: MemoryGame) => void;
  onWin: (level: number) => void;
  onRestart: () => void;
  onNext: () => void;
  /** «‹» — на экран режима; «В меню» в поздравлении — на главный (фича 004). */
  onBack: () => void;
  onMenu: () => void;
}

/** Экран игры «Карточки» (design.md «Игра „Карточки“»). Правила — src/domain/memoryGame.ts. */
export function CardsScreen({ session, s, soundOn, onGameChange, onWin, onRestart, onNext, onBack, onMenu }: CardsScreenProps) {
  const { level, game } = session;
  const grid = gridForLevel(level);
  const nextGrid = gridForLevel(level + 1);
  const [announce, setAnnounce] = useState({ text: '', n: 0 });
  const [showWin, setShowWin] = useState(false);

  const say = useCallback((text: string) => setAnnounce((a) => ({ text, n: a.n + 1 })), []);

  const handleFlip = useCallback(
    (index: number) => {
      const next = flip(game, index);
      const outcome = flipOutcome(game, next);
      if (outcome === 'none') return;
      onGameChange(next);
      if (soundOn) playSound(outcome === 'win' ? 'match' : outcome);
      if (outcome === 'match') say(s.announceMatch);
      if (outcome === 'miss') say(s.announceMiss);
      if (outcome === 'win') onWin(level);
    },
    [game, level, soundOn, s, say, onGameChange, onWin],
  );

  useEffect(() => {
    if (!isMismatchPending(game)) return;
    const t = setTimeout(() => onGameChange(hideMismatch(game)), MISMATCH_HOLD_MS);
    return () => clearTimeout(t);
  }, [game, onGameChange]);

  useEffect(() => {
    if (!isWon(game)) return;
    const t = setTimeout(() => {
      setShowWin(true);
      say(s.winTitle(level));
      if (soundOn) playSound('win');
    }, WIN_DELAY_MS);
    return () => clearTimeout(t);
  }, [game, level, soundOn, s, say]);

  return (
    <main className="screen screen--game">
      <TopBar
        title={s.levelTitle(level)}
        subtitle={s.gameStats(game.moves, game.pairsFound, game.totalPairs)}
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
      <Board grid={grid} game={game} images={cardSetById(session.cardSet).images} s={s} onFlip={handleFlip} />
      <p className="sr-only" role="status" aria-live="polite">
        {announce.text}
        {announce.n % 2 ? ' ' : ''}
      </p>
      {showWin && (
        <Celebration
          title={s.winTitle(level)}
          lines={[s.winMoves(game.moves), s.winNext(nextGrid.short * nextGrid.long)]}
          actionLabel={s.nextLevel}
          balloons
          s={s}
          onAction={onNext}
          onMenu={onMenu}
        />
      )}
    </main>
  );
}
