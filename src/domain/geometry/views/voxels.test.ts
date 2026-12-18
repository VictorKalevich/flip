import { describe, expect, it } from 'vitest';
import { type Heights, countIsUnique, frontArrow, isometric, leftIsUnique, topsVisible, viewOf } from './voxels';

const key = (lines: ReadonlyArray<readonly [readonly [number, number], readonly [number, number]]>) =>
  lines.map(([a, b]) => `${a.join(',')}-${b.join(',')}`).sort();

describe('тело из кубиков (020)', () => {
  it('один кубик: на каждом виде — квадрат, пунктира нет', () => {
    for (const view of ['front', 'top', 'left'] as const) {
      const { lines, dashed, size } = viewOf([[1]], view);
      expect(size).toEqual([1, 1]);
      expect(lines).toHaveLength(4);
      expect(dashed).toEqual([]);
    }
  });

  it('вид спереди — высоты по x, вид слева — по глубине, передний край справа (ЕСКД)', () => {
    // Передний ряд: высоты 1 и 2; задний ряд: только левый столбик высотой 3.
    const body: Heights = [
      [1, 2],
      [3, 0],
    ];
    expect(viewOf(body, 'front').size).toEqual([2, 3]);
    expect(viewOf(body, 'left').size).toEqual([2, 3]);
    expect(viewOf(body, 'top').size).toEqual([2, 2]);
    // Слева видны: передний ряд высотой 2 (справа) и задний высотой 3 (слева).
    const left = key(viewOf(body, 'left').lines);
    expect(left).toContain('0,3-1,3');
    expect(left).toContain('1,2-2,2');
  });

  it('рёбра позади — пунктиром на виде спереди', () => {
    // Высокий столбик спереди закрывает верхнее ребро низкой стенки позади.
    const body: Heights = [
      [0, 3, 0],
      [2, 2, 2],
    ];
    expect(key(viewOf(body, 'front').dashed)).toEqual(['1,2-2,2']);
    const behind: Heights = [
      [2, 2, 2],
      [3, 1, 3],
    ];
    const v = viewOf(behind, 'front');
    expect(key(v.dashed)).toEqual(expect.arrayContaining(['1,1-1,2', '2,1-2,2']));
  });

  it('изометрия: у одного кубика видны 9 рёбер', () => {
    expect(isometric([[1]]).length).toBe(9);
  });

  it('изометрия: на гранях видны рёбра каждого кубика — столбик из двух не похож на высокий кубик', () => {
    // Один кубик — 9 рёбер; второй сверху добавляет 3 вертикальных и 2 стыка на боковых гранях.
    expect(isometric([[2]]).length).toBe(14);
  });

  it('стрелка взгляда спереди — три отрезка с общим остриём на передней грани', () => {
    const arrow = frontArrow([[0, 1]]);
    expect(arrow).toHaveLength(3);
    const tip = arrow[0]![1];
    expect(arrow.every(([a, b]) => a === tip || b === tip)).toBe(true);
  });

  it('видны ли верхушки всех столбиков', () => {
    expect(topsVisible([[1, 1]])).toBe(true);
    // Высокий столбик спереди справа закрывает низкий позади слева.
    expect(
      topsVisible([
        [0, 3],
        [1, 0],
      ]),
    ).toBe(false);
  });

  it('однозначность третьего вида и числа кубиков', () => {
    expect(leftIsUnique([[1, 2]])).toBe(true);
    // Какой столбик выше, видно по виду спереди: линия у переднего — сплошная, у заднего — пунктир.
    expect(
      leftIsUnique([
        [1, 0],
        [2, 0],
      ]),
    ).toBe(true);
    // Два невысоких столбика за высоким видны спереди одним пунктиром: какой ряд выше — не узнать.
    expect(
      leftIsUnique([
        [0, 0, 3],
        [1, 0, 2],
        [0, 0, 1],
      ]),
    ).toBe(false);
    expect(
      countIsUnique([
        [1, 2],
        [0, 1],
      ]),
    ).toBe(true);
    expect(
      countIsUnique([
        [2, 1],
        [1, 2],
      ]),
    ).toBe(false);
  });
});
