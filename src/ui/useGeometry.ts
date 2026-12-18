import { useState } from 'react';
import { TOPICS_OF, type Topic } from '../domain/geometry/problem';
import type { Settings } from '../domain/settings';
import { addSolved, levelSummary } from '../domain/solvedStats';
import { loadGeometryStats, saveGeometryStats } from '../storage/local';

/** «Геометрия»: сколько задач разобрано по темам выбранного раздела и за какое время (фичи 018, 019). */
export function useGeometry({ geometryLevel, geometrySection }: Settings) {
  const [stats, setStats] = useState(loadGeometryStats);
  return {
    summary: levelSummary(stats, TOPICS_OF[geometrySection], geometryLevel),
    solved: (topic: Topic, seconds: number | null) => {
      const next = addSolved(stats, topic, geometryLevel, seconds);
      setStats(next);
      saveGeometryStats(next);
    },
  };
}
