---

description: "Task list for 016-daily-task"
---

# Tasks: Задание дня

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

- [x] T001 `docs/design/design.md` (главный экран, задание дня), контракт `specs/001-memory-cards/contracts/storage.md`
- [x] T002 [US1][US2] Тест `src/domain/daily.test.ts` → `src/domain/daily.ts`, `src/domain/cardsField.ts`, `src/storage/local.ts`
- [x] T003 [US1][US2] Тесты `src/ui/screens/screens.test.tsx` (плитка: задание, начато, выполнено) → `HomeScreen.tsx`, `Icons.tsx`,
  `strings.ts`
- [x] T004 [US1][US2] Тесты `screens.test.tsx` (экраны задания и итог) → `DailyScreen.tsx`, `SudokuScreen.tsx`, `CardsScreen.tsx`,
  `ColorsScreen.tsx`, `EquationsScreen.tsx`, `Celebration.tsx`, `SeriesSummary.tsx`
- [x] T005 `src/ui/useDaily.ts`, `src/ui/App.tsx`
- [x] T006 Проверка в WebKit: все семь дней недели, перезагрузка посреди задания, дни подряд, пропуск
- [x] T007 `README.md`, версия 0.15.0
- [x] T008 Слияние в `main`, push, проверка деплоя, удаление ветки
