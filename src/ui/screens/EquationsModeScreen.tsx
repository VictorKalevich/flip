import { EQUATION_EXAMPLES, EQUATION_LEVELS, EQUATION_TYPES, type EquationType, equationTokens } from '../../domain/equations';
import type { Settings } from '../../domain/settings';
import type { Strings } from '../../i18n/i18n';
import { CheckRow, Segmented } from '../components/Controls';
import { EquationsIcon } from '../components/Icons';
import { MathView } from '../components/MathView';
import { ModeScreen } from '../components/ModeScreen';

interface EquationsModeScreenProps {
  s: Strings;
  settings: Settings;
  onSettingsChange: (patch: Partial<Settings>) => void;
  onStart: () => void;
  onBack: () => void;
}

/** Экран режима «Уравнения»: сложность, типы уравнений, запуск (design.md «Экран режима», фича 007). */
export function EquationsModeScreen({ s, settings, onSettingsChange, onStart, onBack }: EquationsModeScreenProps) {
  const { equationLevel, equationTypes } = settings;
  const setType = (type: EquationType, on: boolean) =>
    onSettingsChange({ equationTypes: EQUATION_TYPES.filter((t) => (t === type ? on : equationTypes.includes(t))) });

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
                  example={<MathView tokens={equationTokens(EQUATION_EXAMPLES[type])} s={s} />}
                  onChange={(on) => setType(type, on)}
                />
              ))}
            </div>
          </div>
        </>
      }
      actionLabel={s.start}
      blocked={equationTypes.length === 0 ? s.chooseType : undefined}
      onAction={onStart}
      onBack={onBack}
    />
  );
}
