import { type CSSProperties, useRef } from 'react';
import { boardLayout } from '../../domain/boardLayout';
import type { Grid } from '../../domain/levels';
import { type MemoryGame, isMismatchPending } from '../../domain/memoryGame';
import type { Strings } from '../../i18n/i18n';
import { useElementSize } from '../useElementSize';
import { MemoryCard } from './MemoryCard';

interface BoardProps {
  grid: Grid;
  game: MemoryGame;
  images: readonly string[];
  /** Картинки — буквы или числа. */
  text?: boolean;
  s: Strings;
  onFlip: (index: number) => void;
}

/** Поле: занимает свободную область, размер карточек — boardLayout (design.md «Раскладка поля»). */
export function Board({ grid, game, images, text, s, onFlip }: BoardProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const { width, height } = useElementSize(areaRef);
  const layout = boardLayout(grid, width, height);
  const pending = isMismatchPending(game);
  const style = {
    '--cols': layout.cols,
    '--card-w': `${layout.cardW}px`,
    '--card-h': `${layout.cardH}px`,
    '--gap': `${layout.gap}px`,
  } as CSSProperties;

  return (
    <div className="board-area" ref={areaRef}>
      {layout.cardW > 0 && (
        <div className={text ? 'board board--text' : 'board'} style={style}>
          {game.cards.map((card, i) => (
            <MemoryCard
              key={card.id}
              index={i}
              total={game.cards.length}
              card={card}
              image={images[card.face] ?? ''}
              miss={pending && game.open.includes(i)}
              s={s}
              onFlip={onFlip}
            />
          ))}
        </div>
      )}
    </div>
  );
}
