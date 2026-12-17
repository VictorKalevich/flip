# Data Model: «Безумие» и «Невозможное»

Дополняет [009 data-model.md](../009-sudoku/data-model.md).

## Уровни и ступени

```ts
SUDOKU_LEVELS = ['easy', 'medium', 'hard', 'extreme', 'insane', 'impossible']
type Tier = 1 | 2 | 3 | 4 | 5 | 6   // 5 — от противного, 6 — предположение внутри предположения
```

`solveByLogic(…, 5).patterns` — сколько рассуждений от противного понадобилось; `(…, 6).patterns` — сколько вложенных.

## Подбор (`src/domain/sudokuGenerator.ts`)

```ts
type SudokuSearch = Generator<void, SudokuPuzzle>
searchSudoku(level, rng, maxAttempts?): SudokuSearch       // останавливается после каждой неудачной попытки
runSearch(search, keepGoing: () => boolean): SudokuPuzzle | null   // null — ещё не найдено, можно продолжить
generateSudoku(level, rng, maxAttempts?): SudokuPuzzle     // без остановок
```

```text
[экран режима] ─Начать→ подбор до 150 мс ─найдено→ [игра]
                              └─нет→ [подбор: части по 30 мс] ─найдено→ [игра]
                                                └─Назад→ [экран режима], подбор забыт
```

## Набор «Невозможного» (`src/domain/sudokuImpossible.ts`, `sudokuShuffle.ts`)

```ts
IMPOSSIBLE: readonly string[]                    // 81 знак, 0 — пусто
shuffleSudoku(digits: Digits, rng: Rng): Digits  // строки и столбцы в тройках, тройки, цифры, отражение
```

Каждое судоку набора: одно решение; `solveByLogic(…, 5).solved = false`; `solveByLogic(…, 6).solved = true`.

## Счётчик

```ts
interface LevelStats { played: number; solved: number; bestSeconds: number | null; totalSeconds: number }
addResult(stats, level, seconds)   // решено без подсказок: played и solved + 1, время учтено
addPlayed(stats, level)            // с подсказками или показан ответ: только played + 1
totalPlayed(stats): number
```

- `LevelStats.played` — целое ≥ `solved`. Нет поля (данные до фичи 010) или неверное значение — `solved`.
