import { memo } from 'react';
import type { Card } from '../../domain/memoryGame';
import type { Strings } from '../../i18n/i18n';

interface MemoryCardProps {
  index: number;
  total: number;
  card: Card;
  image: string;
  /** Несовпавшая пара во время показа (design.md «Карточка», состояние miss). */
  miss: boolean;
  s: Strings;
  onFlip: (index: number) => void;
}

function label(s: Strings, n: number, total: number, card: Card, image: string): string {
  if (card.state === 'down') return s.cardDown(n, total);
  return card.state === 'matched' ? s.cardMatched(n, image) : s.cardUp(n, image);
}

/** Карточка поля: рубашка и лицо, переворот — CSS (app.css `.mcard`). */
export const MemoryCard = memo(function MemoryCard({ index, total, card, image, miss, s, onFlip }: MemoryCardProps) {
  return (
    <button
      type="button"
      className={miss ? 'mcard mcard--miss' : 'mcard'}
      data-state={card.state}
      aria-label={label(s, index + 1, total, card, image)}
      aria-disabled={card.state !== 'down' && !miss}
      onClick={() => onFlip(index)}
    >
      <span className="mcard__inner">
        <span className="mcard__side mcard__back">
          <span className="mcard__mark" />
        </span>
        <span className="mcard__side mcard__face" aria-hidden>
          {image}
        </span>
      </span>
    </button>
  );
});
