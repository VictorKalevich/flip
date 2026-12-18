import { type Equation, type EquationLevel, type EquationType, equationLines, generateEquation } from './equations';
import { plainText } from './mathExpr';
import { pick } from './rng';
import type { TaskGame, TaskSource } from './taskGame';

// Какое уравнение следующее (specs/007-mental-equations/data-model.md); ход игры — taskGame.ts.

export interface EquationOptions {
  /** Отмеченные типы; для игры нужен хотя бы один. */
  equationTypes: readonly EquationType[];
  equationLevel: EquationLevel;
  /** Десять задач с итогом; иначе — без конца. */
  equationSeries: boolean;
}

export type EquationGame = TaskGame<Equation>;

export const equationSource = ({ equationTypes, equationLevel, equationSeries }: EquationOptions): TaskSource<Equation> => ({
  create: (previous, rng) => {
    // Чередование типов: каждый раз сначала нужно выбрать способ решения (research.md, R1).
    const types = equationTypes.length > 1 ? equationTypes.filter((t) => t !== previous?.type) : equationTypes;
    return generateEquation(pick(types, rng), equationLevel, rng);
  },
  key: (equation) => equationLines(equation).map(plainText).join('; '),
  series: equationSeries,
});
