---

description: "Task list for 009-sudoku"
---

# Tasks: Игра «Судоку»

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [research.md](./research.md), [data-model.md](./data-model.md),
[quickstart.md](./quickstart.md)

## Phase 1: Foundational

- [X] T001 `docs/design/design.md`: поле, клавиши, действия, список уровней, статистика, токены `cellMark`, `--text-cell`,
  `--text-note`, экраны, исключение для зоны нажатия; `specs/001-memory-cards/contracts/storage.md` — `sudokuLevel`,
  `flip:v1:sudoku-games`, `flip:v1:sudoku-stats`
- [X] T002 Тест `src/domain/sudokuSolver.test.ts` (разбор поля, связи клеток, одно, несколько и ни одного решения,
  случайное решение) → `src/domain/sudokuGrid.ts`, `src/domain/sudokuSolver.ts`
- [X] T003 Тест `src/domain/sudokuLogic.test.ts` (каждый приём на примере; ступени; логика не противоречит решению; клетка
  для подсказки) → `src/domain/sudokuLogic.ts` по data-model.md, «Решение „как человек“»

## Phase 2: User Story 2 — уровни сложности (P1)

**Independent Test**: по 100 судоку каждого уровня соответствуют research.md, R2.

- [X] T004 [US2] Тест `src/domain/sudokuGenerator.test.ts`: 100 судоку каждого уровня — одно решение, логика его находит,
  приёмы уровня, симметрия (SC-001, FR-003, FR-004), остановка при постоянном `Rng`, время создания (SC-002) →
  `src/domain/sudokuGenerator.ts` по data-model.md, `SudokuPuzzle.level`
- [X] T005 [US2] Тест `src/domain/settings.test.ts` (data-model.md, `Settings.sudokuLevel`) → `src/domain/settings.ts`

## Phase 3: User Story 1 — решить судоку (P1) 🎯

**Independent Test**: «Судоку» → «Начать» → заполнить → «Судоку решено!».

- [X] T006 [US1] Тест `src/domain/sudokuGame.test.ts` (цифра, пометки, стирание, отмена, ошибки по уровням, остаток цифр,
  все пометки, время, конец) → `src/domain/sudokuGame.ts` по data-model.md, `SudokuGame.values`, `SudokuGame.notes`,
  `SudokuGame.history`, `SudokuGame.elapsedMs`
- [X] T007 [US1] Тест `src/ui/clock.test.ts` → `src/ui/clock.ts`, `src/ui/screens/ColorsScreen.tsx`
- [X] T008 [US1] Словари `src/i18n/strings.ts`, тест `src/i18n/i18n.test.ts` (названия всех уровней)
- [X] T009 [US1] Тесты `src/ui/theme.test.ts` (контраст `cellMark`, `track`), `src/ui/screens/screens.test.tsx` (поле,
  подписи VoiceOver, время, кнопки; первая плитка; список уровней) → `src/ui/theme.css`, `src/ui/app.css`,
  `src/ui/components/SudokuBoard.tsx`, `Icons.tsx`, `Controls.tsx`, `src/ui/screens/SudokuScreen.tsx`,
  `SudokuModeScreen.tsx`, `HomeScreen.tsx`, `src/ui/App.tsx` (обновление не перезагружает страницу во время игры)

## Phase 4: User Story 3 — рекорд и статистика (P1)

**Independent Test**: два решения одного уровня, второе быстрее → «Лучшее время!».

- [X] T010 [US3] Тест `src/domain/sudokuStats.test.ts` (первый, рекорд, равное время, уровни независимы, повреждённые
  данные) → `src/domain/sudokuStats.ts` по data-model.md, `LevelStats.solved`, `LevelStats.bestSeconds`,
  `LevelStats.totalSeconds`; `src/storage/local.ts`
- [X] T011 [US3] Тесты `src/ui/screens/screens.test.tsx` (окно: рекорд, первый, обычный; статистика на экране режима;
  рекорд в шапке) → `src/ui/components/Celebration.tsx`, `SudokuResult.tsx`, `ModeScreen.tsx`,
  `src/ui/screens/CardsScreen.tsx`, `SudokuModeScreen.tsx`, `SudokuScreen.tsx`, `src/ui/App.tsx`

## Phase 5: User Story 4 — подсказка и ответ (P2)

**Independent Test**: подсказка → верная цифра; дорешать → статистика прежняя.

- [X] T012 [US4] Тест `src/domain/sudokuGame.test.ts` (какую клетку открывает, закреплена, отмена её не убирает, без
  ограничения числа, ответ) → `src/domain/sudokuGame.ts` по data-model.md, `SudokuGame.hinted`, `SudokuGame.revealed`
- [X] T013 [US4] Тесты `src/ui/screens/screens.test.tsx` (кнопки, показанный ответ, окно без рекорда) →
  `src/ui/screens/SudokuScreen.tsx`, `src/ui/App.tsx`

## Phase 6: User Story 5 — вернуться к начатому (P2)

**Independent Test**: ходы → перезагрузка → «Продолжить».

- [X] T014 [US5] Тест `src/domain/sudokuSaves.test.ts` (запись и чтение, уровни независимы, повреждённые данные) →
  `src/domain/sudokuSaves.ts`, `src/storage/local.ts`
- [X] T015 [US5] Тесты `src/ui/screens/screens.test.tsx` («Продолжить» со временем, «Новая игра») →
  `src/ui/screens/SudokuModeScreen.tsx`, `SudokuScreen.tsx`, `src/ui/App.tsx`

## Phase 7: User Story 6 — длинный список игр (P2)

**Independent Test**: 10 плиток на 375×667 — прокрутка до версии.

- [X] T016 [US6] Тест `src/ui/design-system.test.ts` (экран растёт с содержимым, прокрутка не отключена); проверка в
  браузере с 10 плитками; при необходимости — `src/ui/app.css`

## Phase 8: Polish

- [X] T017 Проверка в браузере (Chrome и WebKit) по quickstart.md: обе темы, 390×844, 375×667, 320×568, альбомная; время
  создания каждого уровня (SC-002); «Карточки», «Цвета» и экраны других режимов не изменились
- [X] T018 `README.md`, `CLAUDE.md`, описания в `vite.config.ts` и `package.json`, версия 0.8.0
- [X] T019 Слияние в `main`, push, проверка деплоя, удаление ветки

## Dependencies

T001 → остальные; T002 → T003 → T004 → T006 → T009; T005, T007, T008 — до T009; T010 → T011; T012 → T013; T014 → T015.
Истории 3–5 меняют `SudokuScreen.tsx` и `App.tsx`, поэтому идут последовательно. MVP — истории 2 и 1: без уровней нечего
решать.
