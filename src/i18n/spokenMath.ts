import type { Token } from '../domain/mathExpr';
import type { Strings } from './strings';

/** Формула словами для VoiceOver: «логарифм по основанию 2 от икс равно 5» (design.md «Доступность»). */
export function spokenMath(tokens: readonly Token[], s: Strings): string {
  const m = s.math;
  const signs: Record<string, string> = {
    x: m.x,
    y: m.y,
    '=': m.equals,
    '+': m.plus,
    '−': m.minus,
    '±': m.plusMinus,
    '·': m.times,
    '/': m.over,
    '(': m.open,
    ')': m.close,
  };
  const speak = (list: readonly Token[]): string => list.map(word).filter(Boolean).join(' ');
  /** Границы суммы в показателе, под корнем и в модуле на экране видны, на слух — нет. */
  const group = (list: readonly Token[]) =>
    list.some((t) => t === ' + ' || t === ' − ') ? `${m.open} ${speak(list)} ${m.close}` : speak(list);

  function word(t: Token): string {
    if (typeof t === 'string') return signs[t.trim()] ?? t.trim();
    if ('root' in t) return t.root === 2 ? m.squareRoot(group(t.body)) : m.cubeRoot(group(t.body));
    if ('abs' in t) return m.modulus(group(t.abs));
    if ('log' in t) return m.log(speak(t.log));
    if ('sub' in t) return speak(t.sub);
    const exponent = group(t.sup);
    if (exponent === '2') return m.squared;
    return exponent === '3' ? m.cubed : m.power(exponent);
  }

  return speak(tokens);
}
