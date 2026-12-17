# Data Model: Игра «Судоку»

Клетки — номера 0–80 слева направо, сверху вниз. Поле — 81 число, 0 — пусто.

## Поле и решение (`src/domain/sudokuGrid.ts`, `sudokuSolver.ts`)

```ts
type Digits = readonly number[]
UNITS: 27 строк, столбцов и квадратов · PEERS[cell]: 20 связанных клеток · sees(a, b)
parseDigits(text: string): Digits | null      // «53..7….» или с нулями, ровно 81 знак
formatDigits(digits: Digits): string          // для хранения, пусто — «0»
countSolutions(digits: Digits, limit = 2): number
solveDigits(digits: Digits, rng?: Rng): Digits | null   // с rng — случайное решение
```

## Решение «как человек» (`src/domain/sudokuLogic.ts`)

```ts
type Tier = 1 | 2 | 3 | 4                     // приёмы уровней research.md, R2
interface LogicResult { solved: boolean; digits: Digits; patterns: number; longestChain: number }
solveByLogic(digits: Digits, tier: Tier): LogicResult
openings(digits: Digits): number              // сколько клеток можно заполнить сразу приёмом «единственное место»
easiestCell(digits: Digits): number | null    // клетка, которую логика открывает первой
```

`patterns` — сколько раз понадобились приёмы именно этой ступени (без одиночных цифр). На каждом шаге берётся самый простой
из сработавших приёмов; среди цепочек — самая короткая.

## Создание (`src/domain/sudokuGenerator.ts`)

```ts
SUDOKU_LEVELS = ['easy', 'medium', 'hard', 'extreme']
interface SudokuPuzzle { level: SudokuLevel; givens: Digits; solution: Digits }
generateSudoku(level: SudokuLevel, rng: Rng): SudokuPuzzle
```

## SudokuGame (`src/domain/sudokuGame.ts`)

| Поле | Тип | Правило |
|---|---|---|
| `level`, `givens`, `solution` | `SudokuPuzzle` | не меняются |
| `values` | `Digits` | условие, поставленные и открытые подсказкой цифры |
| `notes` | `number[]` | пометки клетки, бит `1 << (цифра − 1)`; у заполненной — 0 |
| `hinted` | `number[]` | клетки, открытые подсказкой; их не изменить |
| `revealed` | `boolean` | показан ответ |
| `elapsedMs` | число ≥ 0 | время на экране игры |
| `history` | `{ values, notes }[]` | состояния до ходов; на устройстве не хранится |

```text
newSudokuGame(puzzle)
enterDigit(game, cell, digit)  цифра; та же цифра — стереть; пометка этой цифры уходит из связанных клеток
toggleNote(game, cell, digit)  только в пустой клетке
eraseCell(game, cell)          цифру или все пометки
fillNotes(game)                все возможные цифры во все пустые клетки
clearNotes(game)               убрать все пометки; hasNotes(game) — есть ли они
undo(game)                     предыдущее состояние; открытые подсказки остаются
hintCell(game, selected)       выбранная пустая или неверная → первая неверная → easiestCell
openHint(game, cell)           верная цифра, клетка — в hinted
revealAnswer(game)             revealed = true
shownDigits(game)              что видно на поле: values, после ответа — solution
addTime(game, ms)              после конца игры не растёт
errorCells(game)               повторы; на «Лёгком» — ещё и неверные
digitsLeft(game)               9 − сколько цифр стоит на поле, не меньше 0
isSolved(game)                 values = solution
isFinished(game)               isSolved или revealed
isAssisted(game)               hinted не пусто или revealed
usesAutoNotes(level)           «Сложный», «Экстрим»
```

Ход в условие, в подсказанную клетку и после конца игры возвращает ту же игру — в истории его нет.

```text
[нет игры] ─Начать→ [идёт] ─последняя верная цифра→ [решено] → статистика, если без подсказок; незаконченная удаляется
                      ├─Ответ→ [показан ответ] → незаконченная удаляется
                      └─Назад, сворачивание→ [сохранена] ─Продолжить→ [идёт]
```

## SudokuStats (`src/domain/sudokuStats.ts`)

```ts
interface LevelStats { solved: number; bestSeconds: number | null; totalSeconds: number }
type SudokuStats = Record<SudokuLevel, LevelStats>
type ResultKind = 'first' | 'record' | 'usual'
resultKind(best: number | null, seconds: number): ResultKind     // равное время — usual
addResult(stats, level, seconds): SudokuStats
averageSeconds(level: LevelStats): number | null
parseStats(raw: string | null): SudokuStats
```

Время — целые секунды (отброшены доли): рекорд сравнивается по тому, что видно на экране.

## Settings (дополнение)

- `sudokuLevel`: `'easy' | 'medium' | 'hard' | 'extreme'`, умолчание `easy`.

Хранение — [contracts/storage.md](../001-memory-cards/contracts/storage.md).
