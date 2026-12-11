import { useEffect, useRef } from 'react';
import type { Strings } from '../../i18n/i18n';
import { Balloons } from './Balloons';
import { Trophy } from './Icons';

interface CelebrationProps {
  level: number;
  moves: number;
  nextCards: number;
  s: Strings;
  onNext: () => void;
  onMenu: () => void;
}

/** Поздравление с прохождением уровня: шарики и окно (design.md «Поздравление»). */
export function Celebration({ level, moves, nextCards, s, onNext, onMenu }: CelebrationProps) {
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => nextRef.current?.focus({ preventScroll: true }), []);

  return (
    <div className="celebration">
      <Balloons />
      <div className="panel celebration__card" role="dialog" aria-modal="true" aria-labelledby="celebration-title">
        <Trophy className="celebration__trophy" />
        <h2 className="celebration__title" id="celebration-title">
          {s.winTitle(level)}
        </h2>
        <p className="celebration__text">
          {s.winMoves(moves)}
          <br />
          {s.winNext(nextCards)}
        </p>
        <div className="celebration__actions">
          <button type="button" className="btn btn--primary" ref={nextRef} onClick={onNext}>
            {s.nextLevel}
          </button>
          <button type="button" className="btn" onClick={onMenu}>
            {s.toMenu}
          </button>
        </div>
      </div>
    </div>
  );
}
