import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../rng';
import { TASK_LEVELS } from '../../taskGame';
import { isVerdict } from '../draft';
import { generateProblem } from '../problem';
import type { P3 } from '../vec3';
import { lineKind, onLine, position } from './epure';
import { type Heights, countIsUnique, countOf, leftIsUnique, topsVisible, viewOf } from './voxels';

const play = (topic: 'cubes' | 'epure', level: (typeof TASK_LEVELS)[number]) => {
  const rng = mulberry32(11);
  return Array.from({ length: 200 }, () => generateProblem(topic, level, rng));
};

describe('ответы «Черчения» (020 SC-001, SC-002)', () => {
  it.each(TASK_LEVELS)('виды, %s: число кубиков и ответ-чертёж совпадают с телом; ответ однозначен', (level) => {
    for (const p of play('cubes', level)) {
      const h = JSON.parse(p.key!.replace(/[a-z]+$/, '')) as Heights;
      expect(isVerdict(p.answer)).toBe(true);
      if (!isVerdict(p.answer)) continue;
      // По наглядному изображению тело читается целиком: верх каждого столбика виден.
      if (p.kind !== 'leftFromTwo' && p.kind !== 'countFromViews') expect(topsVisible(h), p.kind).toBe(true);
      if (p.answer.verdict === 'cubeCount') {
        expect(p.answer.args![0]).toBe(String(countOf(h)));
        if (p.kind === 'countFromViews') expect(countIsUnique(h)).toBe(true);
      }
      if (p.answer.verdict === 'drawn') {
        const view = p.answer.args![0]!;
        const drawn = (p.figure.answer?.curves ?? []).length;
        const expected =
          view === 'all'
            ? (['front', 'top', 'left'] as const).reduce((s, v) => s + viewOf(h, v).lines.length + viewOf(h, v).dashed.length, 0)
            : viewOf(h, view as 'front' | 'top' | 'left').lines.length + viewOf(h, view as 'front' | 'top' | 'left').dashed.length;
        expect(drawn, p.kind).toBe(expected);
        if (p.kind === 'leftFromTwo') expect(leftIsUnique(h)).toBe(true);
      }
    }
  });

  it.each(TASK_LEVELS)('эпюр, %s: ответ словом совпадает с положением точек', (level) => {
    for (const p of play('epure', level)) {
      if (!isVerdict(p.answer)) continue;
      const pt = (n: string) => p.space![n] as P3;
      const word = p.answer.verdict;
      if (p.kind === 'lineKind') expect(lineKind(pt('A'), pt('B'))).toBe(word);
      if (p.kind === 'position') expect(position(pt('A'), pt('B'), pt('C'), pt('D'))).toBe(word);
      if (p.kind === 'pointOnLine') expect(onLine(pt('C'), pt('A'), pt('B'))).toBe(word === 'onLine');
    }
  });
});
