# Data Model: Игра «Уравнения»

## Expr — выражение (`src/domain/mathExpr.ts`)

```ts
type Expr =
  | { kind: 'num'; value: number }                              // целое, в записи «−» для отрицательных
  | { kind: 'x' }
  | { kind: 'sum'; left: Expr; right: Expr; minus: boolean }     // a + b, a − b
  | { kind: 'product'; left: Expr; right: Expr }                 // 3x, 3(x + 2), (x − 1)(x + 2), 5 · 2ˣ
  | { kind: 'ratio'; left: Expr; right: Expr }                   // x/4, 1/8, 3/2
  | { kind: 'pow'; base: Expr; exp: Expr }
  | { kind: 'log'; base: Expr; arg: Expr }
  | { kind: 'root'; degree: 2 | 3; arg: Expr }

type Token = string | { sup: Token[] } | { sub: Token[] } | { log: Token[] } | { root: 2 | 3; body: Token[] }
tokens(expr: Expr): Token[]        // скобки и знаки расставлены; из токенов — запись, озвучивание, ключ, длина
plainText(tokens: Token[]): string // «log_2(x + 3)», «x^(3/2)» — ключ уравнения
textLength(tokens: Token[]): number // ширина в знаках: индекс — 0,65 знака
```

Скобки: сумма как множитель, основание степени или аргумент логарифма; отношение как основание степени или аргумент
логарифма. Под корнем и в показателе скобок нет — границу показывают черта и верхний индекс.

## Equation (`src/domain/equations.ts`)

```ts
EQUATION_TYPES = ['linear', 'quadratic', 'power', 'exponential', 'logarithmic', 'radical']   // порядок в списке
EQUATION_LEVELS = ['easy', 'medium', 'hard']
interface Fraction { n: number; d: number }                       // несократимая, d ≥ 1
interface Equation { type: EquationType; left: Expr; right: Expr; roots: readonly Fraction[] }  // корни по возрастанию, 1–2
EQUATION_EXAMPLES: Record<EquationType, Equation>                 // примеры в списке типов
generateEquation(type: EquationType, level: EquationLevel, rng: Rng): Equation
equationTokens(equation: Equation): Token[]
answerTokens(roots: readonly Fraction[]): Token[][]               // [«x = 5»] · [«x = ±7»] · [«x₁ = 2», «x₂ = 3»]
```

Шаблоны — таблица research.md, R2. Правила для чисел: корни целые, в сложных — знаменатель ≤ 5; числа в записи не больше
10 000 по модулю.

## EquationGame (`src/domain/equationGame.ts`, только в памяти экрана)

> Предыдущие задачи (`past`, `future`, `previousEquation`) — фича [008](../008-previous-equation/plan.md).

| Поле | Тип | Правило |
|---|---|---|
| `equation` | `Equation` | текущее |
| `number` | целое ≥ 1 | номер с начала игры |
| `revealed` | `boolean` | показан ли ответ |
| `recent` | `string[]` | ключи последних 10 уравнений, включая текущее |

```text
interface EquationOptions { equationTypes: readonly EquationType[]; equationLevel: EquationLevel }
newEquationGame(options, rng)  → number = 1, revealed = false
nextEquation(game, options, rng):
  тип     — случайный из отмеченных, кроме предыдущего (если отмечен не он один)
  ключ в recent → ещё попытка (не больше 50)
  number + 1, revealed = false
toggleAnswer(game)             → revealed = !revealed
```

## Settings (дополнение)

- `equationLevel`: `'easy' | 'medium' | 'hard'`, умолчание `easy`.
- `equationTypes`: подмножество `EQUATION_TYPES` в их порядке, умолчание — все. При чтении неизвестные значения
  отбрасываются; не массив или пусто — умолчание.
