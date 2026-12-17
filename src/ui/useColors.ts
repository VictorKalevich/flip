import { useState } from 'react';
import { nextColorCount, roundKey } from '../domain/colorMemory';
import { addToBook, resultsOf } from '../domain/results';
import type { Settings } from '../domain/settings';
import { loadColorsResults, saveColorsResults } from '../storage/local';
import type { RoundOutcome } from './components/ColorsResultHead';

/** «Цвета»: результаты по настройкам раунда и автоматическая сложность (фича 013). */
export function useColors(settings: Settings, changeSettings: (patch: Partial<Settings>) => void) {
  const [book, setBook] = useState(loadColorsResults);
  const key = roundKey(settings);
  const results = resultsOf(book, key);

  return {
    results,
    finish: (correct: number): RoundOutcome => {
      const updated = addToBook(book, key, correct, 'more');
      setBook(updated);
      saveColorsResults(updated);
      const { colorCount, autoColorCount } = settings;
      const next = autoColorCount ? nextColorCount(colorCount, correct) : colorCount;
      if (next !== colorCount) changeSettings({ colorCount: next });
      return { best: results.best, next: next === colorCount ? null : next };
    },
  };
}
