import { describe, expect, it } from 'vitest';
import type { Figure } from './figure';
import { FIELD, type LabelRequest, layoutFigure, overlaps } from './layout';
import { polar } from './vec';

const triangle: Figure = { points: { A: [0, 0], B: [5, 12], C: [14, 0] }, lines: ['ABCA'] };
const ask = (name: string, value: string): LabelRequest => ({ name, text: '?', value });
const given = (name: string, text: string): LabelRequest => ({ name, text });

const place = (figure: Figure, labels: LabelRequest[]) => {
  const layout = layoutFigure(figure, labels);
  expect(layout).not.toBeNull();
  expect(overlaps(layout!)).toEqual([]);
  return layout!;
};
const kinds = (layout: ReturnType<typeof place>) => layout.strokes.map((s) => s.kind);

describe('размещение чертежа (018 R5, SC-003)', () => {
  it('точки и данные подписаны, подписи в поле и ничего не задевают', () => {
    const { labels } = place(triangle, [given('AB', '13'), given('BC', '15'), ask('AC', '14')]);
    expect(labels.map((l) => l.text).sort()).toEqual(['13', '15', '?', 'A', 'B', 'C'].sort());
    for (const { at } of labels) {
      expect(at[0]).toBeGreaterThan(0);
      expect(at[0]).toBeLessThan(FIELD.width);
      expect(at[1]).toBeGreaterThan(0);
      expect(at[1]).toBeLessThan(FIELD.height);
    }
    expect(labels.find((l) => l.text === '?')).toMatchObject({ kind: 'ask', value: '14' });
  });

  it('y на экране — вниз: вершина выше основания', () => {
    const { labels } = place(triangle, []);
    const y = (name: string) => labels.find((l) => l.text === name)!.at[1];
    expect(y('B')).toBeLessThan(y('A'));
  });

  it('длина, внутри которой есть точка, — с выносной линией', () => {
    const withHeight: Figure = { ...triangle, points: { ...triangle.points, H: [5, 0] }, lines: ['ABCA', 'BH'], right: ['BHA'] };
    expect(kinds(place(withHeight, [given('BC', '15')]))).not.toContain('dimension');
    expect(kinds(place(withHeight, [given('AC', '14')]))).toContain('dimension');
  });

  it('угол — дуга, прямой — уголок, равные — штрихи', () => {
    const marks = (figure: Figure, labels: LabelRequest[] = []) => kinds(place(figure, labels)).filter((k) => k === 'mark').length;
    expect(marks(triangle)).toBe(0);
    expect(marks(triangle, [given('∠A', '67°')])).toBe(1);
    expect(marks({ ...triangle, equal: [['AB', 'BC'], ['AC']] })).toBe(4);
    expect(marks({ ...triangle, equalAngles: [['BAC', 'BCA']] })).toBe(2);
    expect(marks({ ...triangle, parallel: [['AB', 'BC']] })).toBe(2);
  });

  it('построения разбора — отдельно, место под них есть сразу', () => {
    const figure: Figure = { ...triangle, extra: { points: { H: [5, 0] }, lines: ['BH'], right: ['BHC'] } };
    const layout = place(figure, [given('AB', '13')]);
    expect(kinds(layout)).toEqual(expect.arrayContaining(['extra', 'extraMark']));
    expect(layout.labels.find((l) => l.text === 'H')!.kind).toBe('extra');
    const plain = place({ ...figure, extra: { ...figure.extra, lines: [] } }, [given('AB', '13')]);
    const line = (l: typeof layout) => l.strokes.find((s) => s.kind === 'line')!.d;
    expect(line(plain)).toBe(line(layout));
  });

  it('искомая площадь закрашена, «?» внутри', () => {
    const layout = place({ ...triangle, fill: 'S(ABC)', names: { S: 'S(ABC)' } }, [ask('S', '84')]);
    expect(layout.fill).toMatch(/^M/);
    const circle: Figure = { points: { O: [0, 0], A: polar(20, 5) }, circles: [{ center: 'O', r: 5 }], lines: ['OA'] };
    expect(place({ ...circle, fill: 'S(O)', names: { S: 'S(O)' } }, [ask('S', '25π'), given('OA', '5')]).fill).toMatch(/A/);
  });

  it('пунктир и кривые рисуются и мешают подписям (019)', () => {
    const figure: Figure = {
      ...triangle,
      dashed: ['AB'],
      curves: [{ points: [[0, 0], [7, -3], [14, 0]], dashed: true }],
    };
    const layout = place(figure, []);
    expect(kinds(layout).filter((k) => k === 'dashed')).toHaveLength(2);
  });

  it('с полем фигуры масштаб задан радиусом, а не проекцией (019)', () => {
    const frame = { center: [7, 6] as const, radius: 20 };
    const small = place(triangle, []);
    const framed = layoutFigure(triangle, [], { frame })!;
    const span = (l: typeof small) => {
      const xs = l.labels.filter((x) => x.kind === 'point').map((x) => x.at[0]);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(span(framed)).toBeLessThan(span(small));
  });

  it('мягкий режим ставит подписи даже там, где тесно (019)', () => {
    const thin: Figure = { points: { A: [0, 0], B: [100, 0.4], C: [200, 0] }, lines: ['ABCA'] };
    const labels = [given('∠A', '10°'), given('∠C', '10°')];
    expect(layoutFigure(thin, labels)).toBeNull();
    expect(layoutFigure(thin, labels, { lenient: true })!.labels).toHaveLength(5);
  });

  it('виды и эпюр: линии связи, рамка с «?», ответ-чертёж и подпись оси (020)', () => {
    const sheet: Figure = {
      points: { A: [0, 4], B: [0, -3], u: [-3, 0], w: [1, 0] },
      thin: ['AB', 'uw'],
      curves: [{ points: [[2, 1], [4, 1], [4, 3]] }],
      slots: [[[5, 0], [8, 3]]],
      answer: { curves: [{ points: [[5, 0], [8, 3]] }, { points: [[5, 3], [8, 0]], dashed: true }] },
      notes: [{ text: 'x', at: [-3.3, 0.4] }],
    };
    const layout = place(sheet, [{ name: '', text: '?', value: '', at: [6.5, 1.5] }]);
    expect(kinds(layout)).toEqual(expect.arrayContaining(['link', 'slot', 'answer', 'answerDashed', 'line']));
    expect(layout.labels.find((l) => l.kind === 'note')).toMatchObject({ text: 'x' });
    // Чертёж только из кривых и рамок помещается в поле целиком.
    expect(layout.labels.find((l) => l.text === '?')!.at[0]).toBeGreaterThan(FIELD.width / 2);
  });

  it('некуда поставить — чертёж не принят', () => {
    const thin: Figure = { points: { A: [0, 0], B: [100, 0.4], C: [200, 0] }, lines: ['ABCA'] };
    expect(layoutFigure(thin, [given('∠A', '10°'), given('∠C', '10°')])).toBeNull();
  });
});
