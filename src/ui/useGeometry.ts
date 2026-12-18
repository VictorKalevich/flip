import { useState } from 'react';
import { PLANE_TOPICS, type PlaneTopic } from '../domain/geometry/problem';
import type { Settings } from '../domain/settings';
import { addSolved, levelSummary } from '../domain/solvedStats';
import { loadGeometryStats, saveGeometryStats } from '../storage/local';

/** «Геометрия»: сколько задач разобрано по темам и за какое время (фича 018). */
export function useGeometry({ geometryLevel }: Settings) {
  const [stats, setStats] = useState(loadGeometryStats);
  return {
    summary: levelSummary(stats, PLANE_TOPICS, geometryLevel),
    solved: (topic: PlaneTopic, seconds: number | null) => {
      const next = addSolved(stats, topic, geometryLevel, seconds);
      setStats(next);
      saveGeometryStats(next);
    },
  };
}
