import { gridForLevel } from '../../domain/levels';
import type { Progress } from '../../domain/progress';
import type { Lang, Settings } from '../../domain/settings';
import { LANG_NAMES, type Strings } from '../../i18n/i18n';
import { Segmented, Switch } from '../components/Controls';
import { CardsIcon, ColorsIcon } from '../components/Icons';
import { ModeTile } from '../components/ModeTile';

interface HomeScreenProps {
  s: Strings;
  settings: Settings;
  progress: Progress;
  onOpenCards: () => void;
  onOpenColors: () => void;
  onSettingsChange: (patch: Partial<Settings>) => void;
}

const LANGS: Lang[] = ['ru', 'en'];

/** Главный экран: глобальные настройки и список игр (design.md «Главный», фича 004). */
export function HomeScreen({ s, settings, progress, onOpenCards, onOpenColors, onSettingsChange }: HomeScreenProps) {
  const grid = gridForLevel(progress.level);
  return (
    <main className="screen">
      <header>
        <h1 className="title-large">{s.appTitle}</h1>
        <p className="subtitle">{s.appSubtitle}</p>
      </header>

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
        </div>
      </section>

      <section className="section section--games" aria-labelledby="games-title">
        <h2 className="section-title" id="games-title">
          {s.games}
        </h2>
        <ModeTile
          icon={<CardsIcon />}
          title={s.modeCards}
          text={s.modeCardsText}
          badge={s.levelBadge(progress.level, grid.short * grid.long)}
          onClick={onOpenCards}
        />
        <ModeTile
          icon={<ColorsIcon />}
          title={s.modeColors}
          text={s.modeColorsText(settings.colorCount)}
          badge={s.modeColorsBadge(settings.memorizeSeconds)}
          onClick={onOpenColors}
        />
      </section>

      <p className="version">{s.version(__APP_VERSION__, __APP_BUILD__)}</p>
    </main>
  );
}
