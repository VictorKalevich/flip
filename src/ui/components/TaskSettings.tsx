import type { ReactNode } from 'react';
import type { LevelSummary } from '../../domain/solvedStats';
import { SERIES_LENGTH, TASK_LEVELS, type TaskLevel } from '../../domain/taskGame';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';
import { Segmented, Switch } from './Controls';
import { StatsPanel } from './StatsPanel';

interface TaskSettingsProps {
  s: Strings;
  level: TaskLevel;
  series: boolean;
  timer: boolean;
  onLevel: (level: TaskLevel) => void;
  onSeries: (series: boolean) => void;
  onTimer: (timer: boolean) => void;
  /** Строка выбора типов или тем — после сложности. */
  children: ReactNode;
}

/** Строки настроек игр с задачами: сложность, типы, серия, время (design.md «Экран режима», фичи 007 и 015). */
export function TaskSettings({ s, level, series, timer, onLevel, onSeries, onTimer, children }: TaskSettingsProps) {
  return (
    <>
      <div className="row row--stack">
        <span className="row__label" id="task-level-label">
          {s.equationLevel}
        </span>
        <Segmented
          labelledBy="task-level-label"
          value={level}
          options={TASK_LEVELS.map((value) => ({ value, label: s.equationLevels[value] }))}
          onChange={onLevel}
        />
      </div>
      {children}
      <div className="row">
        <span className="row__label" id="task-series-label">
          {s.equationSeries}
        </span>
        <Segmented
          labelledBy="task-series-label"
          value={series ? 'series' : 'endless'}
          options={[
            { value: 'endless', label: s.endless },
            { value: 'series', label: s.problems(SERIES_LENGTH) },
          ]}
          onChange={(value) => onSeries(value === 'series')}
        />
      </div>
      <div className="row">
        <div>
          <p className="row__label" id="task-timer-label">
            {s.equationTimer}
          </p>
          <p className="row__text" id="task-timer-text">
            {s.equationTimerText}
          </p>
        </div>
        <Switch labelledBy="task-timer-label" describedBy="task-timer-text" checked={timer} onChange={onTimer} />
      </div>
    </>
  );
}

interface TaskStatsProps<T extends string> {
  s: Strings;
  level: TaskLevel;
  summary: LevelSummary<T>;
  names: Readonly<Record<T, string>>;
}

/** Сколько задач разобрано на выбранной сложности — всего и по типам (фича 015). */
export function TaskStats<T extends string>({ s, level, summary, names }: TaskStatsProps<T>) {
  const time = (seconds: number | null) => (seconds === null ? '—' : clock(Math.round(seconds)));
  return (
    <StatsPanel
      title={s.levelStats(s.equationLevels[level])}
      figures={[
        { label: s.statExplained, value: String(summary.total) },
        { label: s.statBest, value: time(summary.best) },
        { label: s.statAverage, value: time(summary.average) },
      ]}
      rows={summary.types.map(({ type, count }) => ({ label: names[type], value: String(count) }))}
    />
  );
}
