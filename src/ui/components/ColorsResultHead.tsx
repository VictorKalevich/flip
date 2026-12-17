import { type ColorCount, verdict } from '../../domain/colorMemory';
import { resultKind } from '../../domain/results';
import type { Strings } from '../../i18n/i18n';

export interface RoundOutcome {
  /** Лучший результат с этими настройками до раунда. */
  best: number | null;
  /** Сколько цветов будет дальше, если сложность изменилась. */
  next: ColorCount | null;
  /** Что ещё сказать о раунде: выполнено задание дня. */
  note?: string;
}

interface ColorsResultHeadProps {
  correct: number;
  total: number;
  practice: boolean;
  outcome: RoundOutcome | null;
  s: Strings;
}

/** Счёт, оценка и сравнение с лучшим результатом (design.md «Результат», фича 013). */
export function ColorsResultHead({ correct, total, practice, outcome, s }: ColorsResultHeadProps) {
  const notes: string[] = [];
  if (practice) notes.push(s.practiceNote);
  if (outcome) {
    const { best, next, note } = outcome;
    if (note) notes.push(note);
    const kind = resultKind(best, correct, 'more');
    if (kind === 'record') notes.push(s.recordWas(best ?? 0));
    if (kind === 'usual') notes.push(s.bestScore(s.score(best ?? 0, total)));
    if (next !== null) notes.push(s.nextColors(next));
  }
  return (
    <div className="result-head">
      <p className="result-head__score">{s.score(correct, total)}</p>
      <p className="result-head__verdict">{s.verdicts[verdict(correct, total)]}</p>
      <p className="result-head__note">{notes.join(' · ')}</p>
    </div>
  );
}
