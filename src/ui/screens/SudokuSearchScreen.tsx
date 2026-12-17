import { useEffect } from 'react';
import { type SudokuLevel, type SudokuPuzzle, type SudokuSearch, runSearch } from '../../domain/sudokuGenerator';
import type { Strings } from '../../i18n/i18n';
import { ChevronLeft, SudokuIcon } from '../components/Icons';
import { TopBar } from '../components/TopBar';

interface SudokuSearchScreenProps {
  s: Strings;
  level: SudokuLevel;
  search: SudokuSearch;
  onFound: (puzzle: SudokuPuzzle) => void;
  onBack: () => void;
}

/** Столько подбор работает без паузы: экран успевает ответить на нажатие. */
const SLICE_MS = 30;

/** Подбор редкого судоку (design.md «Игра „Судоку“»): идёт частями, уход с экрана его прекращает. */
export function SudokuSearchScreen({ s, level, search, onFound, onBack }: SudokuSearchScreenProps) {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const work = () => {
      const deadline = performance.now() + SLICE_MS;
      const puzzle = runSearch(search, () => performance.now() < deadline);
      if (puzzle) onFound(puzzle);
      else timer = setTimeout(work);
    };
    timer = setTimeout(work);
    return () => clearTimeout(timer);
  }, [search, onFound]);

  return (
    <main className="screen screen--game">
      <TopBar
        title={s.modeSudoku}
        subtitle={s.sudokuLevels[level]}
        left={
          <button type="button" className="icon-btn" aria-label={s.back} onClick={onBack}>
            <ChevronLeft />
          </button>
        }
      />
      <div className="mode-hero waiting" role="status">
        <span className="mode-hero__icon">
          <SudokuIcon />
        </span>
        <p className="mode-hero__text">{s.searching}</p>
        <p className="mode-hero__text">{s.searchingText}</p>
      </div>
    </main>
  );
}
