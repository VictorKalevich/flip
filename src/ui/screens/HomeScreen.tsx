import type { CardSetId } from '../../domain/cardSets';
import { gridForLevel } from '../../domain/levels';
import type { Progress } from '../../domain/progress';
import type { Lang, Settings } from '../../domain/settings';
import { LANG_NAMES, type Strings } from '../../i18n/i18n';
import { SetPicker, Segmented, Switch } from '../components/Controls';
import { CardsIcon, ColorsIcon } from '../components/Icons';
import { ModeTile } from '../components/ModeTile';

interface HomeScreenProps {
  s: Strings;
  settings: Settings;
  progress: Progress;
  onPlayCards: () => void;
  onPlayColors: () => void;
  onResetProgress: () => void;
  onSettingsChange: (patch: Partial<Settings>) => void;
}

const LANGS: Lang[] = ['ru', 'en'];

/** Главный экран: режимы и настройки (design.md «Главный»). */
export function HomeScreen({
  s,
  settings,
  progress,
  onPlayCards,
  onPlayColors,
  onResetProgress,
  onSettingsChange,
}: HomeScreenProps) {
  const grid = gridForLevel(progress.level);
  return (
    <main className="screen">
      <header>
        <h1 className="title-large">{s.appTitle}</h1>
        <p className="subtitle">{s.appSubtitle}</p>
      </header>

      <section className="section">
        <ModeTile
          icon={<CardsIcon />}
          title={s.modeCards}
          text={s.modeCardsText}
          badge={s.levelBadge(progress.level, grid.short * grid.long)}
          onClick={onPlayCards}
        />
        {progress.level > 1 && (
          <button type="button" className="btn btn--ghost" onClick={onResetProgress}>
            {s.resetProgress}
          </button>
        )}
      </section>

      <section className="section">
        <ModeTile
          icon={<ColorsIcon />}
          title={s.modeColors}
          text={s.modeColorsText}
          badge={s.modeColorsBadge}
          onClick={onPlayColors}
        />
      </section>

      <section className="section" aria-labelledby="settings-title">
        <h2 className="section-title" id="settings-title">
          {s.settings}
        </h2>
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
          <div className="row">
            <span className="row__label" id="sound-label">
              {s.sound}
            </span>
            <Switch labelledBy="sound-label" checked={settings.sound} onChange={(sound) => onSettingsChange({ sound })} />
          </div>
          <div className="row row--stack">
            <span className="row__label" id="pictures-label">
              {s.pictures}
            </span>
            <SetPicker
              labelledBy="pictures-label"
              value={settings.cardSet}
              s={s}
              onChange={(cardSet: CardSetId) => onSettingsChange({ cardSet })}
            />
          </div>
        </div>
      </section>

      <p className="version">{s.version(__APP_VERSION__, __APP_BUILD__)}</p>
    </main>
  );
}
