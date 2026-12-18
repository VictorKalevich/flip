import type { Token } from '../mathExpr';

// Запись вычислений строкой — «BH = √{13² − 5²} = 12», «S_{ABC}» — и её разбор в токены, из которых строятся показ и
// озвучивание (specs/018-school-geometry/research.md, R4).

/** Имена точек — заглавными («ABC», «A₁B₁»); остальные буквы — слова. */
const PIECE = /√\{|_\{|\}|[²³]| [=+−·:∥⊥∼] |[A-Z][A-Z₁₂]*(?![a-z])|[A-Za-z]+|[А-Яа-яЁё]+|\d+|\s+|./gu;
const POWERS: Record<string, string> = { '²': '2', '³': '3' };

export function parseNotation(text: string): Token[] {
  const pieces = text.match(PIECE) ?? [];
  let i = 0;
  const read = (inside: boolean): Token[] => {
    const out: Token[] = [];
    while (i < pieces.length) {
      const piece = pieces[i++]!;
      if (piece === '}' && inside) return out;
      if (piece === '√{') out.push({ root: 2, body: read(true) });
      else if (piece === '_{') out.push({ sub: read(true) });
      else if (POWERS[piece]) out.push({ sup: [POWERS[piece]] });
      else out.push(piece);
    }
    if (inside) throw new Error(`Не закрыта скобка: ${text}`);
    return out;
  };
  return read(false);
}

/** Части, которые не разрываются: перенос строки — только перед «=». */
export const chunks = (text: string): string[] => text.split(' = ').map((part, i) => (i > 0 ? `= ${part}` : part));
