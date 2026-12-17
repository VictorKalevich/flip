import type { SudokuGame } from '../../domain/sudokuGame';
import { SUDOKU_LEVELS, type SudokuLevel } from '../../domain/sudokuGenerator';
import { type SudokuStats, averageSeconds, totalPlayed } from '../../domain/sudokuStats';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';
import { OptionList } from '../components/Controls';
import { SudokuIcon } from '../components/Icons';
import { ModeScreen } from '../components/ModeScreen';

interface SudokuModeScreenProps {
  s: Strings;
  level: SudokuLevel;
  stats: SudokuStats;
  /** Незаконченная игра выбранного уровня. */
  saved: SudokuGame | null;
  onLevelChange: (level: SudokuLevel) => void;
  /** Новая игра; незаконченная того же уровня пропадает. */
  onStart: () => void;
  onResume: () => void;
  onBack: () => void;
}

/** Экран режима «Судоку»: сложность, статистика уровня, запуск (design.md «Экран режима», фича 009). */
export function SudokuModeScreen({ s, level, stats, saved, onLevelChange, onStart, onResume, onBack }: SudokuModeScreenProps) {
  const time = (seconds: number | null) => (seconds === null ? '—' : clock(seconds));
  const { solved, bestSeconds } = stats[level];
  const figures = [
    { label: s.statSolved, value: String(solved) },
    { label: s.statBest, value: time(bestSeconds) },
    { label: s.statAverage, value: time(averageSeconds(stats[level])) },
  ];

  return (
    <ModeScreen
      s={s}
      title={s.modeSudoku}
      icon={<SudokuIcon />}
      text={s.sudokuModeText}
      settings={
        <div className="row row--check-list">
          <div className="option-head">
            <span className="row__label" id="sudoku-level-label">
              {s.sudokuLevel}
            </span>
            <span className="option-head__count">{s.totalPlayed(totalPlayed(stats))}</span>
          </div>
          <OptionList
            labelledBy="sudoku-level-label"
            value={level}
            options={SUDOKU_LEVELS.map((l) => ({
              value: l,
              label: s.sudokuLevels[l],
              text: s.sudokuLevelTexts[l],
              count: stats[l].played,
              countLabel: s.played(stats[l].played),
            }))}
            onChange={onLevelChange}
          />
        </div>
      }
      extra={
        saved && (
          <button type="button" className="btn btn--ghost" onClick={onStart}>
            {s.newGame}
          </button>
        )
      }
      more={
        <section className="section" aria-labelledby="sudoku-stats-title">
          <h2 className="section-title" id="sudoku-stats-title">
            {s.levelStats(s.sudokuLevels[level])}
          </h2>
          <div className="panel stats">
            {figures.map(({ label, value }) => (
              <p key={label}>
                <span className="stats__value">{value}</span>
                <span className="stats__label">{label}</span>
              </p>
            ))}
          </div>
        </section>
      }
      actionLabel={saved ? s.resumeAt(clock(Math.floor(saved.elapsedMs / 1000))) : s.start}
      onAction={saved ? onResume : onStart}
      onBack={onBack}
    />
  );
}
