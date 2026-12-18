import { useState } from 'react';
import { EQUATION_TYPES, type EquationType } from '../domain/equations';
import type { Settings } from '../domain/settings';
import { addSolved, levelSummary } from '../domain/solvedStats';
import { loadEquationStats, saveEquationStats } from '../storage/local';

/** «Уравнения»: сколько задач разобрано и за какое время (фича 015). */
export function useEquations({ equationLevel }: Settings) {
  const [stats, setStats] = useState(loadEquationStats);
  return {
    summary: levelSummary(stats, EQUATION_TYPES, equationLevel),
    solved: (type: EquationType, seconds: number | null) => {
      const next = addSolved(stats, type, equationLevel, seconds);
      setStats(next);
      saveEquationStats(next);
    },
  };
}
