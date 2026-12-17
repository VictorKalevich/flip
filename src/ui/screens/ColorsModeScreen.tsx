import { COLOR_COUNT_OPTIONS, type ColorCount, MEMORIZE_OPTIONS, type MemorizeSeconds } from '../../domain/colorMemory';
import type { Settings } from '../../domain/settings';
import type { Strings } from '../../i18n/i18n';
import { Segmented, Switch } from '../components/Controls';
import { ColorsIcon } from '../components/Icons';
import { ModeScreen } from '../components/ModeScreen';

interface ColorsModeScreenProps {
  s: Strings;
  settings: Settings;
  onSettingsChange: (patch: Partial<Settings>) => void;
  onStart: () => void;
  onBack: () => void;
}

/** Экран режима «Цвета»: время на запоминание, количество, лишние и уникальные цвета, запуск (design.md «Экран режима»). */
export function ColorsModeScreen({ s, settings, onSettingsChange, onStart, onBack }: ColorsModeScreenProps) {
  return (
    <ModeScreen
      s={s}
      title={s.modeColors}
      icon={<ColorsIcon />}
      text={s.colorsModeText(settings.colorCount)}
      settings={
        <>
          <div className="row row--stack">
            <span className="row__label" id="memorize-label">
              {s.memorizeTime}
            </span>
            <Segmented
              labelledBy="memorize-label"
              value={String(settings.memorizeSeconds)}
              options={MEMORIZE_OPTIONS.map((n) => ({ value: String(n), label: s.seconds(n) }))}
              onChange={(v) => onSettingsChange({ memorizeSeconds: Number(v) as MemorizeSeconds })}
            />
          </div>
          <div className="row row--stack">
            <span className="row__label" id="color-count-label">
              {s.colorCount}
            </span>
            <Segmented
              labelledBy="color-count-label"
              value={String(settings.colorCount)}
              options={COLOR_COUNT_OPTIONS.map((n) => ({ value: String(n), label: String(n) }))}
              onChange={(v) => onSettingsChange({ colorCount: Number(v) as ColorCount })}
            />
          </div>
          <div className="row">
            <span className="row__label" id="extra-colors-label">
              {s.extraColors}
            </span>
            <Switch
              labelledBy="extra-colors-label"
              checked={settings.extraColors}
              onChange={(extraColors) => onSettingsChange({ extraColors })}
            />
          </div>
          <div className="row">
            <span className="row__label" id="unique-colors-label">
              {s.uniqueColors}
            </span>
            <Switch
              labelledBy="unique-colors-label"
              checked={settings.uniqueColors}
              onChange={(uniqueColors) => onSettingsChange({ uniqueColors })}
            />
          </div>
        </>
      }
      actionLabel={s.start}
      onAction={onStart}
      onBack={onBack}
    />
  );
}
