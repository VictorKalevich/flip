import { type SudokuGame, wrongCells } from './sudokuGame';
import type { Digits } from './sudokuGrid';
import {
  type Candidates,
  type LogicState,
  type Place,
  type Reason,
  TECHNIQUES,
  type Technique,
  type TechniqueId,
  type UnitKind,
  createState,
  singleAt,
  stillRefuted,
} from './sudokuLogic';
import { lowestDigit } from './sudokuSolver';

// Подсказка с объяснением: какие рассуждения и в каком порядке ведут к следующей цифре (specs/014-sudoku-tools/plan.md).

export interface HintStep {
  technique: TechniqueId;
  digits: readonly number[];
  /** У цепочки и турбо-рыбы: хотя бы одна из этих двух цифр стоит точно. */
  ends: readonly [Place, Place] | null;
  /** Клетки приёма; у последнего шага — клетка с цифрой. */
  cells: readonly number[];
  /** Группы, внутри которых он найден. */
  area: readonly number[];
  unit: UnitKind | null;
  across: UnitKind | null;
  /** Возможные цифры клеток до шага — биты. */
  options: readonly number[];
  /** Что шаг вычёркивает. */
  removed: readonly Candidates[];
  /** Последний шаг: цифра ставится. */
  place: boolean;
}

export interface Hint {
  /** mistake — на поле неверная цифра; plain — выбранную клетку без других цифр не объяснить. */
  kind: 'steps' | 'mistake' | 'plain';
  cell: number;
  digit: number;
  steps: readonly HintStep[];
}

/** Сложнее этого выбранную клетку не объясняем: предположения — только когда без них нет хода. */
const MAX_TIER_AT_CELL = 4;
/** И не длиннее: без промежуточных цифр рассуждений бывает и восемьдесят. */
const MAX_STEPS_AT_CELL = 6;

interface Applied {
  technique: TechniqueId;
  reason: Reason;
  before: LogicState;
  removed: Candidates[];
}

const copy = (state: LogicState): LogicState => ({ ...state, values: [...state.values], options: [...state.options] });

const SINGLES: readonly TechniqueId[] = ['hiddenSingle', 'nakedSingle'];
const eliminations = TECHNIQUES.filter((technique) => !SINGLES.includes(technique.id));

/** Применяет приёмы, пока не поставлена цифра — любая или в клетке target. */
function solveNext(values: Digits, target: number | null): Applied[] | null {
  const state = createState(values);
  const applied: Applied[] = [];
  const known: readonly Pick<Technique, 'id' | 'apply'>[] =
    target === null
      ? TECHNIQUES
      : [
          { id: 'hiddenSingle', apply: (s) => (singleAt(s, target) ? 1 : 0) },
          ...eliminations.filter((technique) => technique.tier <= MAX_TIER_AT_CELL),
        ];
  while (state.placed === null) {
    const before = copy(state);
    const used = known.find((technique) => technique.apply(state) > 0);
    if (!used) return null;
    const reason = state.reason!;
    // Обе постановки в клетку target — под одним приёмом: единственный вариант — без группы.
    const technique = used.id === 'hiddenSingle' && reason.unit === null ? 'nakedSingle' : used.id;
    const removed =
      state.placed === null
        ? before.options.flatMap((mask, cell): Candidates[] => {
            const gone = mask & ~state.options[cell]!;
            return gone ? [[cell, gone]] : [];
          })
        : [];
    applied.push({ technique, reason, before, removed });
  }
  return applied;
}

/** Без каких из прежних исключений рассуждение «от противного» рассыпается. */
function premiseOfRefutation({ technique, reason, before }: Applied, earlier: readonly Applied[]): Candidates[] {
  const options = [...before.options];
  const [cell] = reason.cells as [number];
  const needed: Candidates[] = [];
  for (const { removed } of earlier) {
    const restored = [...options];
    for (const [c, mask] of removed) restored[c]! |= mask;
    if (stillRefuted(before, restored, cell, reason.digits, technique === 'nested')) {
      removed.forEach(([c]) => (options[c] = restored[c]!));
    } else {
      needed.push(...removed);
    }
  }
  return needed;
}

/** От цифры назад: остаются только шаги, чьи исключения нужны следующим. */
function needed(applied: readonly Applied[]): Applied[] {
  const need = new Map<number, number>();
  const steps: Applied[] = [];
  for (let i = applied.length - 1; i >= 0; i--) {
    const step = applied[i]!;
    const useful = i === applied.length - 1 || step.removed.some(([cell, mask]) => (need.get(cell) ?? 0) & mask);
    if (!useful) continue;
    steps.unshift(step);
    const premise = step.reason.premise() ?? premiseOfRefutation(step, applied.slice(0, i));
    for (const [cell, mask] of premise) need.set(cell, (need.get(cell) ?? 0) | mask);
  }
  return steps;
}

function digitsOf(mask: number): number[] {
  const digits: number[] = [];
  for (let left = mask; left; left &= left - 1) digits.push(lowestDigit(left));
  return digits;
}

/** Шаги показывают поле без пропущенных рассуждений: варианты пересчитываются только по оставшимся. */
function explain(values: Digits, applied: readonly Applied[]): HintStep[] {
  const { options } = createState(values);
  return applied.map(({ technique, reason, removed }, i) => {
    const before = [...options];
    const shown = removed.flatMap(([cell, mask]): Candidates[] => (options[cell]! & mask ? [[cell, options[cell]! & mask]] : []));
    for (const [cell, mask] of shown) options[cell]! &= ~mask;
    return {
      technique,
      digits: digitsOf(reason.digits),
      ends: reason.ends ?? null,
      cells: reason.cells,
      area: reason.area,
      unit: reason.unit,
      across: reason.across,
      options: before,
      removed: shown,
      place: i === applied.length - 1,
    };
  });
}

/** Следующий ход: сначала неверная цифра, затем выбранная пустая клетка, иначе — самая лёгкая. */
export function findHint(game: SudokuGame, selected: number | null): Hint {
  const { values, solution } = game;
  const wrong = wrongCells(game);
  const mistake = selected !== null && wrong[selected] ? selected : wrong.indexOf(true);
  if (mistake >= 0) return { kind: 'mistake', cell: mistake, digit: solution[mistake]!, steps: [] };

  const target = selected !== null && values[selected] === 0 ? selected : null;
  const applied = needed(solveNext(values, target) ?? []);
  if (applied.length === 0 || (target !== null && applied.length > MAX_STEPS_AT_CELL)) {
    const cell = target ?? values.indexOf(0);
    return { kind: 'plain', cell, digit: solution[cell]!, steps: [] };
  }
  const cell = applied[applied.length - 1]!.reason.cells[0]!;
  return { kind: 'steps', cell, digit: solution[cell]!, steps: explain(values, applied) };
}
