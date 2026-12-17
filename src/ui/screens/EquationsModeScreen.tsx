import { SERIES_LENGTH } from '../../domain/equationGame';
import type { LevelSummary } from '../../domain/equationStats';
import { EQUATION_EXAMPLES, EQUATION_LEVELS, EQUATION_TYPES, type EquationType, equationLines } from '../../domain/equations';
import type { Settings } from '../../domain/settings';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';
import { CheckRow, Segmented, Switch } from '../components/Controls';
import { EquationsIcon } from '../components/Icons';
import { MathView } from '../components/MathView';
import { ModeScreen } from '../components/ModeScreen';
import { StatsPanel } from '../components/StatsPanel';

interface EquationsModeScreenProps {
  s: Strings;
  settings: Settings;
  /** Сколько задач разобрано на выбранной сложности. */
  summary: LevelSummary;
  onSettingsChange: (patch: Partial<Settings>) => void;
  onStart: () => void;
  onBack: () => void;
}

const example = (type: EquationType) => equationLines(EQUATION_EXAMPLES[type]).flatMap((line, i) => (i > 0 ? [', ', ...line] : line));

/** Экран режима «Уравнения»: сложность, типы, серия, время, статистика (design.md «Экран режима», фичи 007 и 015). */
export function EquationsModeScreen({ s, settings, summary, onSettingsChange, onStart, onBack }: EquationsModeScreenProps) {
  const { equationLevel, equationTypes, equationSeries, equationTimer } = settings;
  const setType = (type: EquationType, on: boolean) =>
    onSettingsChange({ equationTypes: EQUATION_TYPES.filter((t) => (t === type ? on : equationTypes.includes(t))) });
  const time = (seconds: number | null) => (seconds === null ? '—' : clock(Math.round(seconds)));

  return (
    <ModeScreen
      s={s}
      title={s.modeEquations}
      icon={<EquationsIcon />}
      text={s.equationsModeText}
      settings={
        <>
          <div className="row row--stack">
            <span className="row__label" id="equation-level-label">
              {s.equationLevel}
            </span>
            <Segmented
              labelledBy="equation-level-label"
              value={equationLevel}
              options={EQUATION_LEVELS.map((level) => ({ value: level, label: s.equationLevels[level] }))}
              onChange={(level) => onSettingsChange({ equationLevel: level })}
            />
          </div>
          <div className="row row--check-list">
            <span className="row__label" id="equation-types-label">
              {s.equationTypes}
            </span>
            <div className="check-list" role="group" aria-labelledby="equation-types-label">
              {EQUATION_TYPES.map((type) => (
                <CheckRow
                  key={type}
                  checked={equationTypes.includes(type)}
                  label={s.equationTypeNames[type]}
                  example={<MathView tokens={example(type)} s={s} />}
                  onChange={(on) => setType(type, on)}
                />
              ))}
            </div>
          </div>
          <div className="row">
            <span className="row__label" id="equation-series-label">
              {s.equationSeries}
            </span>
            <Segmented
              labelledBy="equation-series-label"
              value={equationSeries ? 'series' : 'endless'}
              options={[
                { value: 'endless', label: s.endless },
                { value: 'series', label: s.problems(SERIES_LENGTH) },
              ]}
              onChange={(value) => onSettingsChange({ equationSeries: value === 'series' })}
            />
          </div>
          <div className="row">
            <div>
              <p className="row__label" id="equation-timer-label">
                {s.equationTimer}
              </p>
              <p className="row__text" id="equation-timer-text">
                {s.equationTimerText}
              </p>
            </div>
            <Switch
              labelledBy="equation-timer-label"
              describedBy="equation-timer-text"
              checked={equationTimer}
              onChange={(on) => onSettingsChange({ equationTimer: on })}
            />
          </div>
        </>
      }
      more={
        <StatsPanel
          title={s.levelStats(s.equationLevels[equationLevel])}
          figures={[
            { label: s.statExplained, value: String(summary.total) },
            { label: s.statBest, value: time(summary.best) },
            { label: s.statAverage, value: time(summary.average) },
          ]}
          rows={summary.types.map(({ type, count }) => ({ label: s.equationTypeNames[type], value: String(count) }))}
        />
      }
      actionLabel={s.start}
      blocked={equationTypes.length === 0 ? s.chooseType : undefined}
      onAction={onStart}
      onBack={onBack}
    />
  );
}
