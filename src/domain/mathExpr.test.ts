import { describe, expect, it } from 'vitest';
import {
  type Expr,
  X,
  Y,
  abs,
  difference,
  log,
  num,
  plainText,
  plus,
  plusTimes,
  pow,
  product,
  ratio,
  root,
  sum,
  textLength,
  times,
  tokens,
} from './mathExpr';

const text = (e: Expr) => plainText(tokens(e));

describe('запись выражения (007 FR-010)', () => {
  it.each<[string, Expr]>([
    ['5', num(5)],
    ['−5', num(-5)],
    ['3x + 5', plus(times(3, X), 5)],
    ['3x − 5', plus(times(3, X), -5)],
    ['20 − x', difference(num(20), X)],
    ['x/4', ratio(X, num(4))],
    ['x^2 − 5x + 6', plus(plusTimes(pow(X, num(2)), -5, X), 6)],
    ['x^2 + x − 6', plus(plusTimes(pow(X, num(2)), 1, X), -6)],
    ['5(x + 2) − 3(x − 1)', difference(times(5, plus(X, 2)), times(3, plus(X, -1)))],
    ['(x − 3)(x + 5)', product(plus(X, -3), plus(X, 5))],
    ['2(x + 1)^3', times(2, pow(plus(X, 1), num(3)))],
    ['x^(3/2)', pow(X, ratio(num(3), num(2)))],
    ['x^(−2)', pow(X, num(-2))],
    ['2^x', pow(num(2), X)],
    ['5 · 2^x', times(5, pow(num(2), X))],
    ['2^(3x − 1)', pow(num(2), plus(times(3, X), -1))],
    ['log_2 x', log(num(2), X)],
    ['log_x 125', log(X, num(125))],
    ['3 log_2 x', times(3, log(num(2), X))],
    ['log_2(x − 3)', log(num(2), plus(X, -3))],
    ['log_2(1/8)', log(num(2), ratio(num(1), num(8)))],
    ['log_2(log_3 x)', log(num(2), log(num(3), X))],
    ['log_6 x + log_6(x + 5)', sum(log(num(6), X), log(num(6), plus(X, 5)))],
    ['√(x + 7)', root(2, plus(X, 7))],
    ['∛(x)', root(3, X)],
    ['2√(x) + 3', plus(times(2, root(2, X)), 3)],
    ['x + 2y', plusTimes(X, 2, Y)],
    ['|x − 3|', abs(plus(X, -3))],
    ['3|x + 2| − 1', plus(times(3, abs(plus(X, 2))), -1)],
    ['12/(x + 2)', ratio(num(12), plus(X, 2))],
    ['(x^2 − x)/(x − 1)', ratio(plusTimes(pow(X, num(2)), -1, X), plus(X, -1))],
  ])('%s', (expected, expr) => {
    expect(text(expr)).toBe(expected);
  });

  it('нулевое слагаемое и множитель 1 не пишутся', () => {
    expect(text(plus(X, 0))).toBe('x');
    expect(text(plusTimes(pow(X, num(2)), 0, X))).toBe('x^2');
    expect(text(times(1, X))).toBe('x');
  });

  it('индексы и корень — отдельные токены, под корнем и в показателе скобок нет', () => {
    expect(tokens(pow(num(2), plus(X, 1)))).toEqual(['2', { sup: ['x', ' + ', '1'] }]);
    expect(tokens(log(num(2), X))).toEqual([{ log: ['2'] }, ' ', 'x']);
    expect(tokens(root(3, plus(X, -2)))).toEqual([{ root: 3, body: ['x', ' − ', '2'] }]);
  });

  it('длина: индекс уже обычного знака', () => {
    expect(textLength(['x', ' + ', '12'])).toBe(6);
    expect(textLength(['2', { sup: ['x'] }])).toBeCloseTo(1.65);
    expect(textLength([{ log: ['1', '0'] }, ' ', 'x'])).toBeCloseTo(3 + 1.3 + 2);
    expect(textLength([{ root: 2, body: ['x'] }])).toBe(2);
    expect(textLength([{ abs: ['x'] }])).toBe(3);
  });
});
