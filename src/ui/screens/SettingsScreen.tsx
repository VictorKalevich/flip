import { type Lang, type Settings, THEMES } from '../../domain/settings';
import { LANG_NAMES, type Strings } from '../../i18n/i18n';
import { Backup } from '../components/Backup';
import { Segmented, Switch } from '../components/Controls';
import { ChevronLeft } from '../components/Icons';
import { TopBar } from '../components/TopBar';

interface SettingsScreenProps {
  s: Strings;
  settings: Settings;
  /** Умеет ли браузер не гасить экран. */
  canKeepAwake: boolean;
  onSettingsChange: (patch: Partial<Settings>) => void;
  onBack: () => void;
}

const LANGS: Lang[] = ['ru', 'en'];

/** Общие настройки всех игр (design.md «Настройки», фича 011). */
export function SettingsScreen({ s, settings, canKeepAwake, onSettingsChange, onBack }: SettingsScreenProps) {
  return (
    <main className="screen screen--mode screen--settings">
      <TopBar
        title={s.settings}
        left={
          <button type="button" className="icon-btn" aria-label={s.toMenu} onClick={onBack}>
            <ChevronLeft />
          </button>
        }
      />
      <div className="panel settings">
        <div className="row">
          <span className="row__label" id="lang-label">
            {s.language}
          </span>
          <Segmented
            labelledBy="lang-label"
            value={settings.lang}
            options={LANGS.map((l) => ({ value: l, label: LANG_NAMES[l], lang: l }))}
            onChange={(lang) => onSettingsChange({ lang })}
          />
        </div>
        <div className="row row--stack">
          <span className="row__label" id="theme-label">
            {s.theme}
          </span>
          <Segmented
            labelledBy="theme-label"
            value={settings.theme}
            options={THEMES.map((theme) => ({ value: theme, label: s.themes[theme] }))}
            onChange={(theme) => onSettingsChange({ theme })}
          />
        </div>
        <div className="row">
          <span className="row__label" id="sound-label">
            {s.sound}
          </span>
          <Switch labelledBy="sound-label" checked={settings.sound} onChange={(sound) => onSettingsChange({ sound })} />
        </div>
        <div className="row">
          <div>
            <p className="row__label" id="keep-awake-label">
              {s.keepAwake}
            </p>
            <p className="row__text" id="keep-awake-text">
              {canKeepAwake ? s.keepAwakeText : s.keepAwakeUnavailable}
            </p>
          </div>
          <Switch
            labelledBy="keep-awake-label"
            describedBy="keep-awake-text"
            checked={settings.keepAwake && canKeepAwake}
            disabled={!canKeepAwake}
            onChange={(keepAwake) => onSettingsChange({ keepAwake })}
          />
        </div>
      </div>
      <Backup s={s} />
    </main>
  );
}
