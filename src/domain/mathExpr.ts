// Выражения уравнений (specs/007-mental-equations/data-model.md, Expr). Из токенов строятся запись на экране,
// озвучивание, ключ уравнения и длина — скобки и знаки расставляются только здесь.

export type Expr =
  | { kind: 'num'; value: number }
  | { kind: 'x' }
  | { kind: 'y' }
  | { kind: 'sum'; left: Expr; right: Expr; minus: boolean }
  | { kind: 'product'; left: Expr; right: Expr }
  | { kind: 'ratio'; left: Expr; right: Expr }
  | { kind: 'pow'; base: Expr; exp: Expr }
  | { kind: 'log'; base: Expr; arg: Expr }
  | { kind: 'root'; degree: 2 | 3; arg: Expr }
  | { kind: 'abs'; arg: Expr };

export type Token =
  | string
  | { sup: Token[] }
  | { sub: Token[] }
  | { log: Token[] }
  | { root: 2 | 3; body: Token[] }
  | { abs: Token[] };

export const X: Expr = { kind: 'x' };
/** Второе неизвестное систем (фича 015). */
export const Y: Expr = { kind: 'y' };
export const num = (value: number): Expr => ({ kind: 'num', value });
export const sum = (left: Expr, right: Expr): Expr => ({ kind: 'sum', left, right, minus: false });
export const difference = (left: Expr, right: Expr): Expr => ({ kind: 'sum', left, right, minus: true });
export const product = (left: Expr, right: Expr): Expr => ({ kind: 'product', left, right });
export const ratio = (left: Expr, right: Expr): Expr => ({ kind: 'ratio', left, right });
export const pow = (base: Expr, exp: Expr): Expr => ({ kind: 'pow', base, exp });
export const log = (base: Expr, arg: Expr): Expr => ({ kind: 'log', base, arg });
export const root = (degree: 2 | 3, arg: Expr): Expr => ({ kind: 'root', degree, arg });
export const abs = (arg: Expr): Expr => ({ kind: 'abs', arg });

/** k · e; множитель 1 не пишется. */
export const times = (k: number, e: Expr): Expr => (k === 1 ? e : product(num(k), e));

/** e + k · term со знаком k; нулевое слагаемое не пишется. */
export function plusTimes(e: Expr, k: number, term: Expr): Expr {
  if (k === 0) return e;
  return k > 0 ? sum(e, times(k, term)) : difference(e, times(-k, term));
}

/** e + n со знаком n; нулевое слагаемое не пишется. */
export function plus(e: Expr, n: number): Expr {
  if (n === 0) return e;
  return n > 0 ? sum(e, num(n)) : difference(e, num(-n));
}

const parens = (e: Expr): Token[] => ['(', ...tokens(e), ')'];

const isAtom = (e: Expr) => e.kind === 'x' || e.kind === 'y' || (e.kind === 'num' && e.value >= 0);

const factor = (e: Expr): Token[] => (e.kind === 'sum' ? parens(e) : tokens(e));

/** Между числом и следующим множителем: «5 · 2ˣ», «3 log₂ x», «3x». */
function separator(left: Expr, right: Expr): Token[] {
  if (left.kind !== 'num') return [];
  if (right.kind === 'log') return [' '];
  return right.kind === 'num' || (right.kind === 'pow' && right.base.kind === 'num') ? [' · '] : [];
}

export function tokens(e: Expr): Token[] {
  switch (e.kind) {
    case 'num':
      return e.value < 0 ? ['−', String(-e.value)] : [String(e.value)];
    case 'x':
    case 'y':
      return [e.kind];
    case 'sum':
      return [
        ...tokens(e.left),
        e.minus ? ' − ' : ' + ',
        ...(e.minus && e.right.kind === 'sum' ? parens(e.right) : tokens(e.right)),
      ];
    case 'product':
      return [...factor(e.left), ...separator(e.left, e.right), ...factor(e.right)];
    case 'ratio':
      return [...factor(e.left), '/', ...factor(e.right)];
    case 'pow':
      return [...(isAtom(e.base) ? tokens(e.base) : parens(e.base)), { sup: tokens(e.exp) }];
    case 'log':
      return [{ log: tokens(e.base) }, ...(isAtom(e.arg) ? [' ', ...tokens(e.arg)] : parens(e.arg))];
    case 'root':
      return [{ root: e.degree, body: tokens(e.arg) }];
    case 'abs':
      return [{ abs: tokens(e.arg) }];
  }
}

const ROOT_SIGNS = { 2: '√', 3: '∛' } as const;

/** Запись одной строкой — ключ уравнения: «log_2(x + 3)», «x^(3/2)». */
export function plainText(list: readonly Token[]): string {
  return list
    .map((t) => {
      if (typeof t === 'string') return t;
      if ('root' in t) return `${ROOT_SIGNS[t.root]}(${plainText(t.body)})`;
      if ('abs' in t) return `|${plainText(t.abs)}|`;
      if ('log' in t) return `log_${plainText(t.log)}`;
      if ('sub' in t) return `_${plainText(t.sub)}`;
      return t.sup.length === 1 ? `^${plainText(t.sup)}` : `^(${plainText(t.sup)})`;
    })
    .join('');
}

/** Индексы мельче основного текста — как `.math__sup` в app.css. */
const INDEX_SCALE = 0.65;

/** Ширина записи в знаках — для размера текста. */
export function textLength(list: readonly Token[]): number {
  return list.reduce((total, t) => {
    if (typeof t === 'string') return total + t.length;
    if ('root' in t) return total + 1 + textLength(t.body);
    if ('abs' in t) return total + 2 + textLength(t.abs);
    if ('log' in t) return total + 'log'.length + INDEX_SCALE * textLength(t.log);
    return total + INDEX_SCALE * textLength('sub' in t ? t.sub : t.sup);
  }, 0);
}
