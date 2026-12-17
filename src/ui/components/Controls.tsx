import type { ReactNode } from 'react';
import { CARD_SETS, type CardSetId, imagesOf } from '../../domain/cardSets';
import type { Lang } from '../../domain/settings';
import type { Strings } from '../../i18n/i18n';
import { Check, ChevronDown } from './Icons';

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
  describedBy?: string;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

/** Переключатель как в iOS (design.md «Переключатель»). */
export function Switch({ checked, labelledBy, describedBy, disabled, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      className="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
    >
      <span className="switch__thumb" />
    </button>
  );
}

interface PickerProps {
  options: ReadonlyArray<{ value: number; label: string }>;
  value: number;
  labelledBy: string;
  onChange: (value: number) => void;
}

/** Системный список для длинного выбора (design.md «Выбор из списка»). */
export function Picker({ options, value, labelledBy, onChange }: PickerProps) {
  return (
    <span className="picker">
      <select className="picker__select" value={value} aria-labelledby={labelledBy} onChange={(e) => onChange(Number(e.target.value))}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="picker__icon" />
    </span>
  );
}

interface CheckRowProps {
  checked: boolean;
  label: string;
  example: ReactNode;
  onChange: (checked: boolean) => void;
}

/** Строка списка с галочкой и примером (design.md «Строка с галочкой»). */
export function CheckRow({ checked, label, example, onChange }: CheckRowProps) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} className="check-row" onClick={() => onChange(!checked)}>
      <span className="check-row__box">{checked && <Check className="check-row__mark" />}</span>
      <span className="row__label">{label}</span>
      <span className="check-row__example">{example}</span>
    </button>
  );
}

interface OptionListProps<T extends string> {
  /** note — что на этом варианте сейчас; count — число справа, countLabel — оно же словами для VoiceOver. */
  options: ReadonlyArray<{ value: T; label: string; text: string; note?: string; count: number; countLabel: string }>;
  value: T;
  labelledBy: string;
  onChange: (value: T) => void;
}

/** Выбор одного варианта из списка с пояснениями и числами (design.md «Список вариантов»). */
export function OptionList<T extends string>({ options, value, labelledBy, onChange }: OptionListProps<T>) {
  return (
    <div className="option-list" role="radiogroup" aria-labelledby={labelledBy}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          className="check-row"
          onClick={() => onChange(o.value)}
        >
          <span className="check-row__box">{o.value === value && <Check className="check-row__mark" />}</span>
          <span className="check-row__body">
            <span className="row__label">{o.label}</span>
            <span className="check-row__text">{o.text}</span>
            {o.note && <span className="check-row__note">{o.note}</span>}
          </span>
          <span className="check-row__count" aria-hidden>
            {o.count}
          </span>
          <span className="sr-only">{o.countLabel}</span>
        </button>
      ))}
    </div>
  );
}

interface SetPickerProps {
  value: CardSetId;
  labelledBy: string;
  s: Strings;
  lang: Lang;
  onChange: (id: CardSetId) => void;
}

/** Плитки наборов картинок (design.md «Плитки наборов»). */
export function SetPicker({ value, labelledBy, s, lang, onChange }: SetPickerProps) {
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
          <span className={set.text ? 'set-tile__preview set-tile__preview--text' : 'set-tile__preview'} aria-hidden>
            {imagesOf(set.id, lang).preview.map((img) => (
              <span key={img}>{img}</span>
            ))}
          </span>
          <span className="set-tile__name">{s.sets[set.id]}</span>
        </button>
      ))}
    </div>
  );
}
