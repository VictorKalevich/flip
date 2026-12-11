import { CARD_SETS, type CardSetId } from '../../domain/cardSets';
import type { Strings } from '../../i18n/i18n';

interface SegmentedProps<T extends string> {
  options: ReadonlyArray<{ value: T; label: string; lang?: string }>;
  value: T;
  labelledBy: string;
  onChange: (value: T) => void;
}

/** Сегменты (design.md «Сегменты»): выбранный — aria-pressed. */
export function Segmented<T extends string>({ options, value, labelledBy, onChange }: SegmentedProps<T>) {
  return (
    <div className="segmented" role="group" aria-labelledby={labelledBy}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="segmented__item"
          lang={o.lang}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

interface SwitchProps {
  checked: boolean;
  labelledBy: string;
  onChange: (checked: boolean) => void;
}

/** Переключатель как в iOS (design.md «Переключатель»). */
export function Switch({ checked, labelledBy, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      className="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      onClick={() => onChange(!checked)}
    >
      <span className="switch__thumb" />
    </button>
  );
}

interface SetPickerProps {
  value: CardSetId;
  labelledBy: string;
  s: Strings;
  onChange: (id: CardSetId) => void;
}

/** Плитки наборов картинок (design.md «Плитки наборов»). */
export function SetPicker({ value, labelledBy, s, onChange }: SetPickerProps) {
  return (
    <div className="set-grid" role="group" aria-labelledby={labelledBy}>
      {CARD_SETS.map((set) => (
        <button
          key={set.id}
          type="button"
          className="set-tile"
          aria-pressed={set.id === value}
          onClick={() => onChange(set.id)}
        >
          <span className="set-tile__preview" aria-hidden>
            {set.preview.map((img) => (
              <span key={img}>{img}</span>
            ))}
          </span>
          <span className="set-tile__name">{s.sets[set.id]}</span>
        </button>
      ))}
    </div>
  );
}
