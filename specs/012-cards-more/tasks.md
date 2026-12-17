---

description: "Task list for 012-cards-more"
---

# Tasks: «Карточки» — сохранение, результаты, уровни, тройки

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

## Phase 1: Foundational

- [x] T001 `docs/design/design.md`: выбор из списка, последние результаты, экран режима и игра «Карточки», наборы, раскладка; контракт
  `specs/001-memory-cards/contracts/storage.md`
- [x] T002 [US5] Тесты `src/domain/memoryGame.test.ts`, `src/domain/levels.test.ts` (тройки, лимит) → `memoryGame.ts`, `levels.ts`
- [x] T003 [US2] Тест `src/domain/results.test.ts` → `src/domain/results.ts`
- [x] T004 [US3] Тест `src/domain/progress.test.ts` (открыт и выбран, прежний формат) → `src/domain/progress.ts`
- [x] T005 [US5] Тесты `src/domain/cardSets.test.ts`, `src/domain/settings.test.ts` (новые наборы, алфавиты, `matchKind`, `moveLimit`) →
  `cardSets.ts`, `settings.ts`
- [x] T006 [US1] Тест `src/domain/cardsField.test.ts` → `src/domain/cardsField.ts`, `src/storage/local.ts`

## Phase 2: Экраны

- [x] T007 [US2][US3] Тесты `src/ui/screens/screens.test.tsx` (экран режима: уровень, пары/тройки, лимит, статистика) →
  `CardsModeScreen.tsx`, `Controls.tsx` (`Picker`), `StatsPanel.tsx`, `SudokuModeScreen.tsx`, `strings.ts`, `app.css`
- [x] T008 [US2][US4] Тесты `screens.test.tsx` (шапка с лимитом, окна: рекорд, обычный, ходы закончились) → `CardsResult.tsx`,
  `CardsScreen.tsx`, `Celebration.tsx`, `Board.tsx`, `MemoryCard.tsx`
- [x] T009 [US1] `src/ui/App.tsx`: сохранение поля, подтверждения, «Продолжить», выбор уровня; `HomeScreen.tsx`

## Phase 3: Polish

- [x] T010 Проверка в WebKit: перезагрузка посреди поля, тройки, лимит, наборы; 390, 320, альбомная, тёмная
- [x] T011 `README.md`, версия 0.11.0
- [x] T012 Слияние в `main`, push, проверка деплоя, удаление ветки

## Dependencies

T001 → T002–T006 → T007 → T008 → T009 → T010–T012.
