import type { Rng } from '../rng';
import type { Figure } from './figure';
import type { AskId, FactId, NoteId, Phrase, VerdictId } from './phrases';
import type { Solid } from './solid';
import type { Num } from './value';
import type { P } from './vec';
import type { P3 } from './vec3';

/** Утверждение условия: фраза или готовая запись — «MN ∥ AC». */
export type Fact = string | Phrase<FactId>;

export interface Step {
  note: Phrase<NoteId>;
  /** Вычисления — в записи notation.ts. */
  lines: readonly string[];
}

/** Ответ словом: «скрещиваются», «вид слева — на чертеже» (фича 020). */
export interface Verdict {
  verdict: VerdictId;
  args?: readonly string[];
}

export const isVerdict = (answer: Num | Verdict): answer is Verdict => typeof answer === 'object' && 'verdict' in answer;

/** Задача, какой её создаёт шаблон. */
export interface Draft {
  facts: readonly Fact[];
  /** Данные: имя измерения (figure.ts) — значение. */
  given: Readonly<Record<string, Num>>;
  find: string;
  /** Вопрос словами, если имени мало: «Найди площадь треугольника ABC». */
  ask?: Phrase<AskId>;
  answer: Num | Verdict;
  /** Чертёж; у объёмной задачи — проекция её исходного вида, её задаёт problem.ts. */
  figure: Figure;
  /** Фигура в пространстве (фича 019): по ней — измерения, видимость и поворот. */
  solid?: Solid;
  /** Точки в пространстве без чертежа-проекции — эпюр (фича 020): по ним — измерения. */
  space?: Readonly<Record<string, P3>>;
  /** Где на чертеже «?», если искомое — не измерение: место ответа-чертежа. */
  askAt?: P;
  /** Чем задачи различаются, если не данными: тело из кубиков. */
  key?: string;
  steps: readonly Step[];
}

/** null — числа не подошли, нужна другая попытка. */
export type Template = (rng: Rng) => Draft | null;
export type Templates = Readonly<Record<string, Template>>;

export const by = (note: NoteId | Phrase<NoteId>, ...lines: string[]): Step => ({
  note: typeof note === 'string' ? [note] : note,
  lines,
});
