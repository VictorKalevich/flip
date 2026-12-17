import {
  COLOR_COUNT_OPTIONS,
  type ColorCount,
  MEMORIZE_OPTIONS,
  type MemorizeSeconds,
  RECALL_OPTIONS,
  type RecallSeconds,
} from '../../domain/colorMemory';
import { type Results, average } from '../../domain/results';
import type { Settings } from '../../domain/settings';
import type { Strings } from '../../i18n/i18n';
import { Segmented, Switch } from '../components/Controls';
import { ColorsIcon } from '../components/Icons';
import { ModeScreen } from '../components/ModeScreen';
import { StatsPanel } from '../components/StatsPanel';

interface ColorsModeScreenProps {
  s: Strings;
  settings: Settings;
  /** Результаты с выбранными настройками раунда. */
  results: Results;
  onSettingsChange: (patch: Partial<Settings>) => void;
  onStart: () => void;
  onBack: () => void;
}

type SwitchKey = 'extraColors' | 'uniqueColors' | 'reverseColors' | 'repeatColors';

const SWITCHES: ReadonlyArray<{ key: SwitchKey; id: string }> = [
  { key: 'extraColors', id: 'extra-colors-label' },
  { key: 'uniqueColors', id: 'unique-colors-label' },
  { key: 'reverseColors', id: 'reverse-colors-label' },
  { key: 'repeatColors', id: 'repeat-colors-label' },
];

/** Экран режима «Цвета»: время, количество, задания, статистика, запуск (design.md «Экран режима», фича 013). */
export function ColorsModeScreen({ s, settings, results, onSettingsChange, onStart, onBack }: ColorsModeScreenProps) {
  const { colorCount } = settings;
  const figure = (value: number | null) => (value === null ? '—' : s.decimal(value));
  return (
    <ModeScreen
      s={s}
      title={s.modeColors}
      icon={<ColorsIcon />}
      text={settings.reverseColors ? s.colorsModeTextReversed(colorCount) : s.colorsModeText(colorCount)}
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
            <span className="row__label" id="recall-label">
              {s.recallTime}
            </span>
            <Segmented
              labelledBy="recall-label"
              value={String(settings.recallSeconds)}
              options={RECALL_OPTIONS.map((n) => ({ value: String(n), label: s.recallTimes[n] }))}
              onChange={(v) => onSettingsChange({ recallSeconds: Number(v) as RecallSeconds })}
            />
          </div>
          <div className="row row--stack">
            <span className="row__label" id="color-count-label">
              {s.colorCount}
            </span>
            <Segmented
              labelledBy="color-count-label"
              value={String(colorCount)}
              options={COLOR_COUNT_OPTIONS.map((n) => ({ value: String(n), label: String(n) }))}
              onChange={(v) => onSettingsChange({ colorCount: Number(v) as ColorCount })}
            />
          </div>
          <div className="row">
            <div>
              <p className="row__label" id="auto-count-label">
                {s.autoColorCount}
              </p>
              <p className="row__text" id="auto-count-text">
                {s.autoColorCountText}
              </p>
            </div>
            <Switch
              labelledBy="auto-count-label"
              describedBy="auto-count-text"
              checked={settings.autoColorCount}
              onChange={(autoColorCount) => onSettingsChange({ autoColorCount })}
            />
          </div>
          {SWITCHES.map(({ key, id }) => (
            <div key={key} className="row">
              <span className="row__label" id={id}>
                {s[key]}
              </span>
              <Switch labelledBy={id} checked={settings[key]} onChange={(on) => onSettingsChange({ [key]: on })} />
            </div>
          ))}
        </>
      }
      more={
        <StatsPanel
          title={s.levelStats(s.theseSettings)}
          figures={[
            { label: s.statPlayed, value: String(results.count) },
            { label: s.statBestScore, value: figure(results.best) },
            { label: s.statAverageScore, value: figure(average(results)) },
          ]}
          last={results.count > 0 ? s.lastResults(results.last.join(', ')) : undefined}
        />
      }
      actionLabel={s.start}
      onAction={onStart}
      onBack={onBack}
    />
  );
}
