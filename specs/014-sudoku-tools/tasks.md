---

description: "Task list for 014-sudoku-tools"
---

# Tasks: «Судоку» — развилки, подсказка с объяснением, проверка, метки, клавиатура

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

## Phase 1: Foundational

- [x] T001 `docs/design/design.md`: игра «Судоку», поле, токены развилок и меток, панель подсказки; контракт
  `specs/001-memory-cards/contracts/storage.md`
- [x] T002 [US1][US3][US4][US5][US6] Тесты `src/domain/sudokuGame.test.ts` → `src/domain/sudokuGame.ts`
- [x] T003 [US3] Тесты `src/domain/sudokuSaves.test.ts` (история, прежний формат, повреждения) → `src/domain/sudokuSaves.ts`
- [x] T004 [US2] Тесты `src/domain/sudokuHints.test.ts` (каждый шаг верен, лишних нет, ошибка, выбранная клетка) →
  `src/domain/sudokuLogic.ts`, `src/domain/sudokuHints.ts`
- [x] T005 Тест `src/domain/settings.test.ts` → `src/domain/settings.ts`

## Phase 2: Экраны

- [x] T006 [US8] Тест `src/ui/sudokuKeys.test.ts` → `src/ui/sudokuKeys.ts`
- [x] T007 Контраст новых токенов: `src/ui/theme.test.ts` → `src/ui/theme.css`
- [x] T008 [US1][US3][US4][US5] Тесты `src/ui/screens/screens.test.tsx` → `SudokuBoard.tsx`, `SudokuTools.tsx`, `SudokuKeypad.tsx`,
  `Icons.tsx`, `app.css`, `strings.ts`
- [x] T009 [US2] Тесты `screens.test.tsx` (панель подсказки) → `SudokuHint.tsx`
- [x] T010 [US6][US7][US8][US9] `SudokuScreen.tsx`, `SudokuModeScreen.tsx`, `Controls.tsx`, `App.tsx`

## Phase 3: Polish

- [x] T011 Проверка в WebKit: развилки, отмена после перезагрузки, подсказки всех уровней, метки, клавиатура, пауза; 390, SE, 320,
  альбомная, тёмная; время генератора до и после
- [x] T012 `README.md`, версия 0.13.0
- [x] T013 Слияние в `main`, push, проверка деплоя, удаление ветки

## Dependencies

T001 → T002 → T003; T004, T005 → T006–T010 → T011–T013.
