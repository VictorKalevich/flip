import { describe, expect, it } from 'vitest';
import { type Figure, measure, pointNames, resolve } from './figure';
import { polar } from './vec';

const triangle: Figure = {
  points: { A: [0, 0], B: [0, 3], C: [4, 0], H: [4 * 0.36, 3 * 0.64] },
  lines: ['ABCA'],
  names: { S: 'S(ABC)', h: 'AH', p: 'p(ABC)', k: 2 },
};

describe('измерения чертежа (018)', () => {
  it('имена точек из записи', () => {
    expect(pointNames('ABCA')).toEqual(['A', 'B', 'C', 'A']);
    expect(pointNames('A₁B₁')).toEqual(['A₁', 'B₁']);
    expect(pointNames('aOb')).toEqual(['a', 'O', 'b']);
  });

  it('длина, угол, площадь, периметр', () => {
    expect(measure(triangle, 'BC')).toBeCloseTo(5);
    expect(measure(triangle, '∠BAC')).toBeCloseTo(90);
    expect(measure(triangle, '∠AHC')).toBeCloseTo(90);
    expect(measure(triangle, 'S_{ABC}')).toBeCloseTo(6);
    expect(measure(triangle, 'P(ABC)')).toBeCloseTo(12);
  });

  it('∠B — угол фигуры при вершине B', () => {
    expect(resolve(triangle, '∠B')).toBe('∠ABC');
    expect(measure(triangle, '∠B')).toBeCloseTo(53.1301, 3);
    expect(resolve({ ...triangle, angles: { B: 'ABH' } }, '∠B')).toBe('∠ABH');
  });

  it('обозначения — через names, синус — по углу', () => {
    expect(measure(triangle, 'S')).toBeCloseTo(6);
    expect(measure(triangle, 'h')).toBeCloseTo(2.4);
    expect(measure(triangle, 'p')).toBeCloseTo(6);
    expect(measure(triangle, 'k')).toBe(2);
    expect(measure(triangle, 'sin B')).toBeCloseTo(0.8);
    expect(measure(triangle, 'tan C')).toBeCloseTo(0.75);
  });

  it('круг, сектор, дуга, кольцо', () => {
    const circle: Figure = {
      points: { O: [0, 0], A: [6, 0], B: polar(60, 6) },
      circles: [
        { center: 'O', r: 6 },
        { center: 'O', r: 2 },
      ],
    };
    expect(measure(circle, 'S(O)')).toBeCloseTo(36 * Math.PI);
    expect(measure(circle, 'C(O)')).toBeCloseTo(12 * Math.PI);
    expect(measure(circle, 'sector(AOB)')).toBeCloseTo(6 * Math.PI);
    expect(measure(circle, 'arc(AOB)')).toBeCloseTo(2 * Math.PI);
    expect(measure(circle, 'ring(O)')).toBeCloseTo(32 * Math.PI);
  });

  it('неизвестное имя — ошибка шаблона', () => {
    expect(() => measure(triangle, 'XY')).toThrow('XY');
    expect(() => measure(triangle, 'q')).toThrow('q');
  });
});
