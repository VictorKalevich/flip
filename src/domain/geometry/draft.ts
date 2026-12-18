import type { Rng } from '../rng';
import type { Figure } from './figure';
import type { AskId, FactId, NoteId, Phrase } from './phrases';
import type { Solid } from './solid';
import type { Num } from './value';

/** Утверждение условия: фраза или готовая запись — «MN ∥ AC». */
export type Fact = string | Phrase<FactId>;

export interface Step {
  note: Phrase<NoteId>;
  /** Вычисления — в записи notation.ts. */
  lines: readonly string[];
}

/** Задача, какой её создаёт шаблон. */
export interface Draft {
  facts: readonly Fact[];
  /** Данные: имя измерения (figure.ts) — значение. */
  given: Readonly<Record<string, Num>>;
  find: string;
  /** Вопрос словами, если имени мало: «Найди площадь треугольника ABC». */
  ask?: Phrase<AskId>;
  answer: Num;
  /** Чертёж; у объёмной задачи — проекция её исходного вида, её задаёт problem.ts. */
  figure: Figure;
  /** Фигура в пространстве (фича 019): по ней — измерения, видимость и поворот. */
  solid?: Solid;
  steps: readonly Step[];
}

/** null — числа не подошли, нужна другая попытка. */
export type Template = (rng: Rng) => Draft | null;
export type Templates = Readonly<Record<string, Template>>;

export const by = (note: NoteId | Phrase<NoteId>, ...lines: string[]): Step => ({
  note: typeof note === 'string' ? [note] : note,
  lines,
});
