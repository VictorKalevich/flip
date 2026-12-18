import { useEffect, useRef } from 'react';
import { type Step, isVerdict } from '../../domain/geometry/draft';
import { chunks, parseNotation } from '../../domain/geometry/notation';
import { type Problem, answerText } from '../../domain/geometry/problem';
import { localMath, problemText, unbroken } from '../../i18n/geometry';
import type { Strings } from '../../i18n/i18n';
import { MathView } from './MathView';

/** Текст с записью: на экране неразрывные пробелы держат данные вместе, VoiceOver читает обычный текст. */
export function GeometryText({ text, s }: { text: string; s: Strings }) {
  return <MathView tokens={parseNotation(text)} spoken={parseNotation(text.replace(/\u00a0/g, ' '))} wrap s={s} />;
}

/** Вычисление разбора: переносится только перед «=». */
const calculation = (line: string, s: Strings) => chunks(localMath(line, s.geometry)).map(unbroken).join(' ');

/** Условие задачи (design.md «Игра „Геометрия“»). */
export function ProblemText({ problem, s }: { problem: Problem; s: Strings }) {
  return (
    <p className="problem__text">
      <GeometryText text={problemText(problem, s.geometry)} s={s} />
    </p>
  );
}

/** Ответ записью или словом; ответ-чертёж — на чертеже, здесь — его название (фича 020). */
export function ProblemAnswer({ problem, s }: { problem: Problem; s: Strings }) {
  const { answer } = problem;
  if (isVerdict(answer)) return <>{s.geometry.verdicts[answer.verdict](...(answer.args ?? []))}</>;
  return <GeometryText text={unbroken(localMath(answerText(problem), s.geometry))} s={s} />;
}

/** Разбор: свойство и вычисления. Открылся под чертежом — прокручивается в поле зрения. */
export function ProblemSteps({ steps, s }: { steps: readonly Step[]; s: Strings }) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.current?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }, []);
  return (
    <ol ref={list} className="equation-steps problem-steps">
      {steps.map(({ note: [id, ...args], lines }, i) => (
        <li key={i}>
          <p className="equation-steps__note">{s.geometry.notes[id](...args)}</p>
          {lines.map((line, j) => (
            <p key={j} className="problem-steps__line">
              <GeometryText text={calculation(line, s)} s={s} />
            </p>
          ))}
        </li>
      ))}
    </ol>
  );
}

/** Задача в итоге серии: условие и ответ. */
export function ProblemRow({ problem, s }: { problem: Problem; s: Strings }) {
  return (
    <>
      <p className="series__problem">
        <GeometryText text={problemText(problem, s.geometry)} s={s} />
      </p>
      <p className="series__answer">
        <ProblemAnswer problem={problem} s={s} />
      </p>
    </>
  );
}
