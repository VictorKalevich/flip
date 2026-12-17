import { PLANE_TOPICS, type PlaneTopic } from '../../domain/geometry/problem';
import type { Settings } from '../../domain/settings';
import type { LevelSummary } from '../../domain/solvedStats';
import type { Strings } from '../../i18n/i18n';
import { CheckRow } from '../components/Controls';
import { GeometryIcon } from '../components/Icons';
import { ModeScreen } from '../components/ModeScreen';
import { TaskSettings, TaskStats } from '../components/TaskSettings';

interface GeometryModeScreenProps {
  s: Strings;
  settings: Settings;
  /** Сколько задач разобрано на выбранной сложности. */
  summary: LevelSummary<PlaneTopic>;
  onSettingsChange: (patch: Partial<Settings>) => void;
  onStart: () => void;
  onBack: () => void;
}

/** Экран режима «Геометрия»: сложность, темы, серия, время, статистика (design.md «Экран режима», фича 018). */
export function GeometryModeScreen({ s, settings, summary, onSettingsChange, onStart, onBack }: GeometryModeScreenProps) {
  const { geometryLevel, planeTopics, geometrySeries, geometryTimer } = settings;
  const g = s.geometry;
  const setTopic = (topic: PlaneTopic, on: boolean) =>
    onSettingsChange({ planeTopics: PLANE_TOPICS.filter((t) => (t === topic ? on : planeTopics.includes(t))) });

  return (
    <ModeScreen
      s={s}
      title={g.mode}
      icon={<GeometryIcon />}
      text={g.modeScreenText}
      settings={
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
              {PLANE_TOPICS.map((topic) => (
                <CheckRow
                  key={topic}
                  checked={planeTopics.includes(topic)}
                  label={g.topicNames[topic]}
                  example={g.topicHints[topic]}
                  onChange={(on) => setTopic(topic, on)}
                />
              ))}
            </div>
          </div>
        </TaskSettings>
      }
      more={<TaskStats s={s} level={geometryLevel} summary={summary} names={g.topicNames} />}
      actionLabel={s.start}
      blocked={planeTopics.length === 0 ? g.chooseTopic : undefined}
      onAction={onStart}
      onBack={onBack}
    />
  );
}
