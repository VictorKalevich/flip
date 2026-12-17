import { LEVEL_GRIDS, MATCH_KINDS } from '../../domain/levels';
import type { LevelProgress } from '../../domain/progress';
import { type Results, average } from '../../domain/results';
import type { Settings } from '../../domain/settings';
import type { Strings } from '../../i18n/i18n';
import { Picker, Segmented, SetPicker, Switch } from '../components/Controls';
import { CardsIcon } from '../components/Icons';
import { ModeScreen } from '../components/ModeScreen';
import { StatsPanel } from '../components/StatsPanel';
import { levelDetails } from '../levelDetails';

interface CardsModeScreenProps {
  s: Strings;
  settings: Settings;
  /** Уровни пар или троек — того, что выбрано. */
  levels: LevelProgress;
  /** Результаты выбранного уровня, ходы. */
  results: Results;
  /** Начатое поле можно продолжить — кнопка «Продолжить». */
  resumable: boolean;
  onSettingsChange: (patch: Partial<Settings>) => void;
  onLevelChange: (level: number) => void;
  onPlay: () => void;
  onBack: () => void;
}

/** Экран режима «Карточки»: уровень, что искать, картинки, результаты (design.md «Экран режима», фича 012). */
export function CardsModeScreen({
  s,
  settings,
  levels,
  results,
  resumable,
  onSettingsChange,
  onLevelChange,
  onPlay,
  onBack,
}: CardsModeScreenProps) {
  const { matchKind, moveLimit } = settings;
  const moves = (value: number | null) => (value === null ? '—' : s.decimal(value));
  return (
    <ModeScreen
      s={s}
      title={s.modeCards}
      icon={<CardsIcon />}
      text={s.cardsModeTexts[matchKind]}
      settings={
        <>
          <div className="row">
            <span className="row__label" id="level-label">
              {s.level}
            </span>
            <Picker
              labelledBy="level-label"
              value={levels.current}
              options={Array.from({ length: levels.level }, (_, i) => ({
                value: i + 1,
                label: `${i + 1} · ${levelDetails(s, matchKind, i + 1, moveLimit)}`,
              }))}
              onChange={onLevelChange}
            />
          </div>
          <div className="row">
            <span className="row__label" id="match-label">
              {s.matchKind}
            </span>
            <Segmented
              labelledBy="match-label"
              value={matchKind}
              options={MATCH_KINDS.map((kind) => ({ value: kind, label: s.matchKinds[kind] }))}
              onChange={(kind) => onSettingsChange({ matchKind: kind })}
            />
          </div>
          <div className="row">
            <div>
              <p className="row__label" id="move-limit-label">
                {s.moveLimit}
              </p>
              <p className="row__text" id="move-limit-text">
                {s.moveLimitText(LEVEL_GRIDS[matchKind].length + 1)}
              </p>
            </div>
            <Switch
              labelledBy="move-limit-label"
              describedBy="move-limit-text"
              checked={moveLimit}
              onChange={(on) => onSettingsChange({ moveLimit: on })}
            />
          </div>
          <div className="row row--stack">
            <span className="row__label" id="pictures-label">
              {s.pictures}
            </span>
            <SetPicker
              labelledBy="pictures-label"
              value={settings.cardSet}
              s={s}
              lang={settings.lang}
              onChange={(cardSet) => onSettingsChange({ cardSet })}
            />
            <p className="row__text">{s.similarPictures}</p>
          </div>
        </>
      }
      more={
        <StatsPanel
          title={s.levelStats(s.levelTitle(levels.current))}
          figures={[
            { label: s.statPassed, value: String(results.count) },
            { label: s.statBestMoves, value: moves(results.best) },
            { label: s.statAverageMoves, value: moves(average(results)) },
          ]}
          last={results.count > 0 ? s.lastResults(results.last.join(', ')) : undefined}
        />
      }
      actionLabel={resumable ? s.resume : s.play}
      onAction={onPlay}
      onBack={onBack}
    />
  );
}
