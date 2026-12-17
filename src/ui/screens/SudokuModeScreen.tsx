import type { Settings } from '../../domain/settings';
import type { SudokuGame } from '../../domain/sudokuGame';
import { SUDOKU_LEVELS } from '../../domain/sudokuGenerator';
import type { SudokuGames } from '../../domain/sudokuSaves';
import { type SudokuStats, averageSeconds, totalPlayed } from '../../domain/sudokuStats';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';
import { OptionList, Switch } from '../components/Controls';
import { SudokuIcon } from '../components/Icons';
import { ModeScreen } from '../components/ModeScreen';
import { StatsPanel } from '../components/StatsPanel';

interface SudokuModeScreenProps {
  s: Strings;
  settings: Settings;
  stats: SudokuStats;
  /** Незаконченные игры по уровням. */
  games: SudokuGames;
  onSettingsChange: (patch: Partial<Settings>) => void;
  /** Новая игра; незаконченная того же уровня пропадает. */
  onStart: () => void;
  onResume: () => void;
  onBack: () => void;
}

/** Экран режима «Судоку»: сложность, помощь, статистика уровня, запуск (design.md «Экран режима», фичи 009 и 014). */
export function SudokuModeScreen({ s, settings, stats, games, onSettingsChange, onStart, onResume, onBack }: SudokuModeScreenProps) {
  const level = settings.sudokuLevel;
  const saved = games[level];
  const time = (seconds: number | null) => (seconds === null ? '—' : clock(seconds));
  const timeOf = (game: SudokuGame) => clock(Math.floor(game.elapsedMs / 1000));
  const { solved, bestSeconds } = stats[level];

  return (
    <ModeScreen
      s={s}
      title={s.modeSudoku}
      icon={<SudokuIcon />}
      settings={
        <>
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
                note: games[l] && s.startedAt(timeOf(games[l])),
                count: stats[l].played,
                countLabel: s.played(stats[l].played),
              }))}
              onChange={(sudokuLevel) => onSettingsChange({ sudokuLevel })}
            />
          </div>
          <div className="row">
            <span className="row__label" id="sudoku-hints-label">
              {s.sudokuHints}
            </span>
            <Switch
              labelledBy="sudoku-hints-label"
              checked={settings.sudokuHints}
              onChange={(sudokuHints) => onSettingsChange({ sudokuHints })}
            />
          </div>
          <div className="row">
            <div>
              <p className="row__label" id="sudoku-check-label">
                {s.sudokuCheck}
              </p>
              <p className="row__text" id="sudoku-check-text">
                {s.sudokuCheckText}
              </p>
            </div>
            <Switch
              labelledBy="sudoku-check-label"
              describedBy="sudoku-check-text"
              checked={settings.sudokuCheck}
              onChange={(sudokuCheck) => onSettingsChange({ sudokuCheck })}
            />
          </div>
        </>
      }
      more={
        <StatsPanel
          title={s.levelStats(s.sudokuLevels[level])}
          figures={[
            { label: s.statSolved, value: String(solved) },
            { label: s.statBest, value: time(bestSeconds) },
            { label: s.statAverage, value: time(averageSeconds(stats[level])) },
          ]}
        />
      }
      actionLabel={saved ? s.resumeAt(timeOf(saved)) : s.newGame}
      onAction={saved ? onResume : onStart}
      second={saved ? { label: s.newGame, onAction: onStart } : undefined}
      onBack={onBack}
    />
  );
}
