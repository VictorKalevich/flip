import { EQUATION_EXAMPLES, EQUATION_TYPES, type EquationType, equationLines } from '../../domain/equations';
import type { Settings } from '../../domain/settings';
import type { LevelSummary } from '../../domain/solvedStats';
import type { Strings } from '../../i18n/i18n';
import { CheckRow } from '../components/Controls';
import { EquationsIcon } from '../components/Icons';
import { MathView } from '../components/MathView';
import { ModeScreen } from '../components/ModeScreen';
import { TaskSettings, TaskStats } from '../components/TaskSettings';

interface EquationsModeScreenProps {
  s: Strings;
  settings: Settings;
  /** Сколько задач разобрано на выбранной сложности. */
  summary: LevelSummary<EquationType>;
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

  return (
    <ModeScreen
      s={s}
      title={s.modeEquations}
      icon={<EquationsIcon />}
      text={s.equationsModeText}
      settings={
        <TaskSettings
          s={s}
          level={equationLevel}
          series={equationSeries}
          timer={equationTimer}
          onLevel={(level) => onSettingsChange({ equationLevel: level })}
          onSeries={(series) => onSettingsChange({ equationSeries: series })}
          onTimer={(timer) => onSettingsChange({ equationTimer: timer })}
        >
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
        </TaskSettings>
      }
      more={<TaskStats s={s} level={equationLevel} summary={summary} names={s.equationTypeNames} />}
      actionLabel={s.start}
      blocked={equationTypes.length === 0 ? s.chooseType : undefined}
      onAction={onStart}
      onBack={onBack}
    />
  );
}
