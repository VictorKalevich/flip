import { MEMORIZE_OPTIONS, type MemorizeSeconds } from '../../domain/colorMemory';
import type { Strings } from '../../i18n/i18n';
import { Segmented } from '../components/Controls';
import { ColorsIcon } from '../components/Icons';
import { ModeScreen } from '../components/ModeScreen';

interface ColorsModeScreenProps {
  s: Strings;
  memorizeSeconds: MemorizeSeconds;
  onMemorizeChange: (seconds: MemorizeSeconds) => void;
  onStart: () => void;
  onBack: () => void;
}

/** Экран режима «Цвета»: время на запоминание (5–30 с), запуск (design.md «Экран режима»). */
export function ColorsModeScreen({ s, memorizeSeconds, onMemorizeChange, onStart, onBack }: ColorsModeScreenProps) {
  return (
    <ModeScreen
      s={s}
      title={s.modeColors}
      icon={<ColorsIcon />}
      text={s.colorsModeText}
      settings={
        <div className="row row--stack">
          <span className="row__label" id="memorize-label">
            {s.memorizeTime}
          </span>
          <Segmented
            labelledBy="memorize-label"
            value={String(memorizeSeconds)}
            options={MEMORIZE_OPTIONS.map((n) => ({ value: String(n), label: s.seconds(n) }))}
            onChange={(v) => onMemorizeChange(Number(v) as MemorizeSeconds)}
          />
        </div>
      }
      actionLabel={s.start}
      onAction={onStart}
      onBack={onBack}
    />
  );
}
