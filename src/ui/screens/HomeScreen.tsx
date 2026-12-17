import type { DailyTask } from '../../domain/daily';
import type { Progress } from '../../domain/progress';
import type { Settings } from '../../domain/settings';
import type { SudokuLevel } from '../../domain/sudokuGenerator';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';
import { CardsIcon, ColorsIcon, DailyIcon, EquationsIcon, Gear, SudokuIcon } from '../components/Icons';
import { ModeTile } from '../components/ModeTile';
import { dailyTitle } from '../dailyTitle';
import { levelDetails } from '../levelDetails';

export type UnfinishedGame = { game: 'sudoku'; level: SudokuLevel; elapsedMs: number } | { game: 'cards'; level: number };

export interface DailyTile {
  task: DailyTask;
  status: 'new' | 'started' | 'done';
  /** Дней подряд на сегодня. */
  streak: number;
}

interface HomeScreenProps {
  s: Strings;
  settings: Settings;
  progress: Progress;
  /** Лучшее время выбранного уровня судоку, с. */
  sudokuBest: number | null;
  /** Незаконченная игра, в которую играли последней. */
  unfinished: UnfinishedGame | null;
  daily: DailyTile;
  onResume: () => void;
  onOpenDaily: () => void;
  onOpenSettings: () => void;
  onOpenSudoku: () => void;
  onOpenCards: () => void;
  onOpenColors: () => void;
  onOpenEquations: () => void;
}

/** Главный экран: «Продолжить», задание дня и список игр (design.md «Главный», фичи 004, 011, 016). */
export function HomeScreen({
  s,
  settings,
  progress,
  sudokuBest,
  unfinished,
  daily,
  onResume,
  onOpenDaily,
  onOpenSettings,
  onOpenSudoku,
  onOpenCards,
  onOpenColors,
  onOpenEquations,
}: HomeScreenProps) {
  const { matchKind, moveLimit } = settings;
  const cardsLevel = progress[matchKind].current;
  const sudokuLevel = s.sudokuLevels[settings.sudokuLevel];
  const dailyBadge = [
    ...(daily.status === 'done' ? [s.dailyCompleted] : daily.status === 'started' ? [s.dailyStarted] : []),
    ...(daily.streak > 0 ? [s.daysInRow(daily.streak)] : []),
  ];
  const describe = (game: UnfinishedGame) =>
    game.game === 'sudoku'
      ? s.unfinishedSudoku(s.sudokuLevels[game.level], clock(Math.floor(game.elapsedMs / 1000)))
      : s.unfinishedCards(game.level);
  return (
    <main className="screen">
      <header className="home-head">
        <h1 className="title-large">{s.appTitle}</h1>
        <button type="button" className="icon-btn" aria-label={s.settings} onClick={onOpenSettings}>
          <Gear />
        </button>
      </header>

      {unfinished && (
        <button type="button" className="btn btn--primary btn--note" onClick={onResume}>
          <span>{s.resume}</span>
          <span className="btn__note">{describe(unfinished)}</span>
        </button>
      )}

      <ModeTile
        icon={<DailyIcon />}
        title={s.daily}
        text={dailyTitle(s, daily.task)}
        badge={dailyBadge.join(' · ')}
        onClick={onOpenDaily}
      />

      <section className="section section--games" aria-labelledby="games-title">
        <h2 className="section-title" id="games-title">
          {s.games}
        </h2>
        <ModeTile
          icon={<SudokuIcon />}
          title={s.modeSudoku}
          text={s.modeSudokuText}
          badge={sudokuBest === null ? sudokuLevel : s.levelWithBest(sudokuLevel, clock(sudokuBest))}
          onClick={onOpenSudoku}
        />
        <ModeTile
          icon={<CardsIcon />}
          title={s.modeCards}
          text={s.modeCardsTexts[matchKind]}
          badge={s.levelBadge(cardsLevel, levelDetails(s, matchKind, cardsLevel, moveLimit))}
          onClick={onOpenCards}
        />
        <ModeTile
          icon={<ColorsIcon />}
          title={s.modeColors}
          text={s.modeColorsText(settings.colorCount)}
          badge={s.modeColorsBadge(
            settings.memorizeSeconds,
            settings.recallSeconds === 0 ? s.noHurry : s.recallTimes[settings.recallSeconds],
          )}
          onClick={onOpenColors}
        />
        <ModeTile
          icon={<EquationsIcon />}
          title={s.modeEquations}
          text={s.modeEquationsText}
          badge={(settings.equationTimer ? s.modeEquationsTimedBadge : s.modeEquationsBadge)(s.equationLevels[settings.equationLevel])}
          onClick={onOpenEquations}
        />
      </section>

      <p className="version">{s.version(__APP_VERSION__, __APP_BUILD__)}</p>
    </main>
  );
}
