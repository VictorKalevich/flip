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
    ':': m.ratio,
    '∠': m.angle,
    '△': m.triangle,
    '∥': m.parallel,
    '⊥': m.perpendicular,
    '∼': m.similar,
    π: m.pi,
    sin: m.sin,
    cos: m.cos,
    tg: m.tan,
    tan: m.tan,
  };
  const speak = (list: readonly Token[]): string => {
    const words: string[] = [];
    list.forEach((t, i) => {
      const previous = list[i - 1];
      // «50°» — «50 градусов»: слово зависит от числа.
      if (typeof t === 'string' && t.trim() === '°' && typeof previous === 'string' && /^\d+$/.test(previous)) {
        words.pop();
        words.push(m.degrees(Number(previous)));
      } else if ((t === '.' || t === ',') && words.length > 0) {
        // Знак препинания условия — к предыдущему слову, без паузы перед ним.
        words.push(`${words.pop()}${t}`);
      } else words.push(word(t));
    });
    return words.filter(Boolean).join(' ');
  };
  /** Границы суммы в показателе, под корнем и в модуле на экране видны, на слух — нет. */
  const group = (list: readonly Token[]) =>
    list.some((t) => t === ' + ' || t === ' − ') ? `${m.open} ${speak(list)} ${m.close}` : speak(list);

  function word(t: Token): string {
    if (typeof t === 'string') {
      const text = t.trim();
      // Имена точек — по буквам: «A B C», «A1 B1».
      if (/^[A-Z][A-Z₁₂]+$/.test(text)) return text.replace(/₁/g, '1').replace(/₂/g, '2').split(/(?=[A-Z])/).join(' ');
      return signs[text] ?? text.replace(/₁/g, '1').replace(/₂/g, '2');
    }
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
