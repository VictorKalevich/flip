import { type GeometryOptions, sectionTopics } from '../../domain/geometry/geometryGame';
import { SECTIONS, TOPICS_OF, type Topic } from '../../domain/geometry/problem';
import type { Settings } from '../../domain/settings';
import type { LevelSummary } from '../../domain/solvedStats';
import type { Strings } from '../../i18n/i18n';
import { CheckRow, Segmented } from '../components/Controls';
import { GeometryIcon } from '../components/Icons';
import { ModeScreen } from '../components/ModeScreen';
import { TaskSettings, TaskStats } from '../components/TaskSettings';

interface GeometryModeScreenProps {
  s: Strings;
  settings: Settings;
  /** Сколько задач разобрано на выбранной сложности в выбранном разделе. */
  summary: LevelSummary<Topic>;
  onSettingsChange: (patch: Partial<Settings>) => void;
  onStart: () => void;
  onBack: () => void;
}

/** Отмеченные темы раздела после переключения галочки. */
function withTopic(options: GeometryOptions, topic: Topic, on: boolean): Partial<Settings> {
  const all = TOPICS_OF[options.geometrySection];
  const picked = all.filter((t) => (t === topic ? on : sectionTopics(options).includes(t)));
  return {
    plane: { planeTopics: picked as Settings['planeTopics'] },
    solid: { solidTopics: picked as Settings['solidTopics'] },
    views: { viewsTopics: picked as Settings['viewsTopics'] },
  }[options.geometrySection];
}

/** Экран режима «Геометрия»: раздел, сложность, темы, серия, время, статистика (design.md «Экран режима», фичи 018–020). */
export function GeometryModeScreen({ s, settings, summary, onSettingsChange, onStart, onBack }: GeometryModeScreenProps) {
  const { geometryLevel, geometrySection, geometrySeries, geometryTimer } = settings;
  const g = s.geometry;
  const picked = sectionTopics(settings);

  return (
    <ModeScreen
      s={s}
      title={g.mode}
      icon={<GeometryIcon />}
      text={g.modeScreenText}
      settings={
        <>
          <div className="row row--stack">
            <span className="row__label" id="geometry-section-label">
              {g.section}
            </span>
            <Segmented
              labelledBy="geometry-section-label"
              value={geometrySection}
              options={SECTIONS.map((section) => ({ value: section, label: g.sectionNames[section] }))}
              onChange={(section) => onSettingsChange({ geometrySection: section })}
            />
          </div>
          <TaskSettings
            s={s}
            level={geometryLevel}
            series={geometrySeries}
            timer={geometryTimer}
            onLevel={(level) => onSettingsChange({ geometryLevel: level })}
            onSeries={(series) => onSettingsChange({ geometrySeries: series })}
            onTimer={(timer) => onSettingsChange({ geometryTimer: timer })}
          >
            <div className="row row--check-list">
              <span className="row__label" id="geometry-topics-label">
                {g.topics}
              </span>
              <div className="check-list" role="group" aria-labelledby="geometry-topics-label">
                {TOPICS_OF[geometrySection].map((topic) => (
                  <CheckRow
                    key={topic}
                    checked={picked.includes(topic)}
                    label={g.topicNames[topic]}
                    example={g.topicHints[topic]}
                    onChange={(on) => onSettingsChange(withTopic(settings, topic, on))}
                  />
                ))}
              </div>
            </div>
          </TaskSettings>
        </>
      }
      more={<TaskStats s={s} level={geometryLevel} summary={summary} names={g.topicNames} />}
      actionLabel={s.start}
      blocked={picked.length === 0 ? g.chooseTopic : undefined}
      onAction={onStart}
      onBack={onBack}
    />
  );
}
