import { DEFAULT_COLOR_COUNT } from '../domain/colorMemory';
import type { DailyTask } from '../domain/daily';
import { SERIES_LENGTH } from '../domain/equationGame';
import type { Strings } from '../i18n/i18n';
import { levelDetails } from './levelDetails';

/** «Судоку · Средний», «Карточки · 36 карточек» — для плитки и окна задания дня. */
export function dailyTitle(s: Strings, task: DailyTask): string {
  switch (task.game) {
    case 'sudoku':
      return s.dailyTask(s.modeSudoku, s.sudokuLevels[task.level]);
    case 'cards':
      return s.dailyTask(
        s.modeCards,
        task.kind === 'pairs' ? levelDetails(s, task.kind, task.level, false) : s.matchKinds[task.kind],
      );
    case 'colors':
      return s.dailyTask(s.modeColors, s.colorsCount(DEFAULT_COLOR_COUNT));
    case 'equations':
      return s.dailyTask(s.modeEquations, s.problems(SERIES_LENGTH));
  }
}
